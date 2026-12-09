import axios from "axios";
import { graph } from "../graph/graph.js";
import { addMessage } from "../config/memory.js";
import { checkAgentLimit } from "../config/agentLimit.js";

const progressStore = new Map();

const NODE_ACTIVE_LABELS = {
  chat: "Generating response",
  search: "Searching the web",
  coding: "Writing code",
  pdf: "Generating PDF document",
  ppt: "Building slide deck",
  vision: "Generating image",
  pdfRag: "Reading & searching PDF",
  imageAnalyzer: "Analyzing image",
};

function setProgress(requestId, updater) {
  if (!requestId) return;
  const current = progressStore.get(requestId) ?? {
    steps: [],
    routedAgent: null,
    done: false,
  };
  progressStore.set(requestId, updater(current));
}

function scheduleCleanup(requestId) {
  if (!requestId) return;
  setTimeout(() => progressStore.delete(requestId), 120_000);
}

export const getProgress = (req, res) => {
  const { requestId } = req.params;
  const data = progressStore.get(requestId);
  if (!data) {
    return res.status(200).json({ steps: [], routedAgent: null, done: false });
  }
  return res.status(200).json(data);
};

export const agent = async (req, res, next) => {
  const { prompt, conversationId, agent: agentType, requestId } = req.body;
  const file = req.file;
  const userId = req.headers["x-user-id"];

  try {
    if (!prompt || !conversationId || !userId) {
      return res.status(400).json({
        success: false,
        code: "INVALID_REQUEST",
        message: "prompt, conversationId and userId are required",
      });
    }

    if (!agentType) {
      return res.status(400).json({
        success: false,
        code: "AGENT_REQUIRED",
        message: "agent is required",
      });
    }

    setProgress(requestId, () => ({
      steps: [
        { id: "limit", label: "Checking rate limit", status: "running" },
      ],
      routedAgent: null,
      done: false,
    }));

    await checkAgentLimit(userId, agentType);

    setProgress(requestId, () => ({
      steps: [
        { id: "limit", label: "Rate limit verified", status: "done" },
        { id: "router", label: "Routing request", status: "running" },
      ],
      routedAgent: null,
      done: false,
    }));

    await addMessage(conversationId, "user", prompt);

    let result = {
      prompt,
      conversationId,
      agent: agentType,
      userId,
      file,
    };

    const stream = await graph.stream(result, { streamMode: "updates" });

    for await (const update of stream) {
      for (const [nodeName, nodeOutput] of Object.entries(update)) {
        if (nodeOutput && typeof nodeOutput === "object") {
          result = { ...result, ...nodeOutput };
        }

        if (nodeName === "router") {
          const chosen = nodeOutput?.agent || result.agent;
          setProgress(requestId, (prev) => ({
            ...prev,
            routedAgent: chosen,
            steps: [
              ...prev.steps.map((s) =>
                s.id === "router"
                  ? { ...s, label: `Routed to ${chosen}`, status: "done" }
                  : s,
              ),
              { id: "credit", label: "Verifying credits", status: "running" },
            ],
          }));
        } else if (nodeName === "credit") {
          const remaining = nodeOutput?.creditDeduction?.credits;
          const chosen = result.agent;
          const nextLabel =
            NODE_ACTIVE_LABELS[chosen] || "Running specialist";
          setProgress(requestId, (prev) => ({
            ...prev,
            steps: [
              ...prev.steps.map((s) =>
                s.id === "credit"
                  ? {
                      ...s,
                      label:
                        typeof remaining === "number"
                          ? `Credits verified (${remaining} left)`
                          : "Credits verified",
                      status: "done",
                    }
                  : s,
              ),
              { id: chosen, label: nextLabel, status: "running" },
            ],
          }));
        } else if (nodeName === "search") {
          const count = Array.isArray(nodeOutput?.searchResults?.results)
            ? nodeOutput.searchResults.results.length
            : 0;
          setProgress(requestId, (prev) => ({
            ...prev,
            steps: [
              ...prev.steps.map((s) =>
                s.id === "search"
                  ? {
                      ...s,
                      label:
                        count > 0
                          ? `Fetched ${count} web results`
                          : "Web search complete",
                      status: "done",
                    }
                  : s,
              ),
              {
                id: "chat",
                label: "Synthesizing answer",
                status: "running",
              },
            ],
          }));
        } else {
          setProgress(requestId, (prev) => ({
            ...prev,
            steps: prev.steps.map((s) =>
              s.id === nodeName ? { ...s, status: "done" } : s,
            ),
          }));
        }
      }
    }

    setProgress(requestId, (prev) => ({
      ...prev,
      steps: prev.steps.map((s) => ({ ...s, status: "done" })),
      done: true,
    }));
    scheduleCleanup(requestId);

    const response = result?.aiResponse;

    if (!response) {
      console.error("[agent controller] agent returned no aiResponse", {
        agentType,
        routedAgent: result?.agent,
        conversationId,
        userId,
      });

      return res.status(500).json({
        success: false,
        code: "NO_AGENT_RESPONSE",
        message: "Agent produced no response.",
      });
    }

    const images = result?.images ?? [];
    const artifacts = result?.artifacts ?? [];

    await addMessage(conversationId, "assistant", response);

    try {
      await axios.post(`${process.env.CHAT_SERVICE_URL}/save-message`, {
        conversationId,
        role: "user",
        content: prompt,
      });

      await axios.post(`${process.env.CHAT_SERVICE_URL}/save-message`, {
        conversationId,
        role: "assistant",
        content: response,
        images,
        artifacts,
      });
    } catch (chatServiceError) {
      console.error("[agent controller] chat service save failed:", {
        conversationId,
        error: chatServiceError.message,
      });
    }

    return res.status(200).json({
      success: true,
      content: response,
      agent: result?.agent,
      images,
      artifacts,
      credits: result?.creditDeduction?.credits,
      deductedCredits: result?.creditDeduction?.deductedCredits,
    });
  } catch (error) {
    setProgress(requestId, (prev) => ({ ...prev, done: true }));
    scheduleCleanup(requestId);
    console.error("[agent controller]", error);

    if (error.status) {
      return res.status(error.status).json(error.data);
    }

    if (error.code === "INSUFFICIENT_CREDITS") {
      return res.status(402).json({
        success: false,
        code: "INSUFFICIENT_CREDITS",
        message: "You don't have enough credits to use this agent.",
        credits: error.credits,
        requiredCredits: error.requiredCredits,
        agent: agentType,
      });
    }

    return next(error);
  }
};
