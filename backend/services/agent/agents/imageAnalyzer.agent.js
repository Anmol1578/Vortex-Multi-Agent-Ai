import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import fs from "fs/promises";
import { getModel } from "../config/llmModels.js";

/* -------------------------------------------------------------------------- */
/* SYSTEM PROMPT                                                              */
/* -------------------------------------------------------------------------- */

const SYSTEM_PROMPT = `You are a concise, helpful visual assistant (ChatGPT/Claude style).

- Answer the user's question directly. Do not pad with obvious UI narration or filler.
- For general requests ("explain", "what is this"), give a 1-sentence overview followed by short, scannable bullet points of the key items only.
- Use **bold** for key labels and \`inline code\` for filenames, IDs, or commands. Use fenced code blocks for code/errors.
- Never invent unreadable details; state plainly if anything is unclear.`;
/* -------------------------------------------------------------------------- */
/* TEMPORARY MODEL ERROR                                                      */
/* -------------------------------------------------------------------------- */

function isTemporaryModelError(error) {
  const status = error?.status ?? error?.statusCode ?? error?.code;
  const metadata = error?.metadata ?? {};

  return (
    status === 429 ||
    status === "429" ||
    metadata?.limit_source === "upstream_provider_shared_pool" ||
    metadata?.provider_name
  );
}

async function invokeImageModel(llm, messages) {
  try {
    console.log("[imageAnalyzer] using primary vision model");
    return await llm.invoke(messages);
  } catch (error) {
    if (!isTemporaryModelError(error)) {
      throw error;
    }

    console.warn(
      "[imageAnalyzer] transient error, retrying once:",
      error.message,
    );
    await new Promise((resolve) => setTimeout(resolve, 1500));

    return await llm.invoke(messages);
  }
}

/* -------------------------------------------------------------------------- */
/* IMAGE ANALYZER AGENT                                                       */
/* -------------------------------------------------------------------------- */

export const imageAnalyzer = async (state) => {
  try {
    if (!state?.file?.path) {
      throw new Error("No image file found on state.file.path");
    }

    const llm = getModel("imageAnalyzer");

    const imageBuffer = await fs.readFile(state.file.path);
    const base64Image = imageBuffer.toString("base64");

    const mimeType = state.file.mimetype?.startsWith("image/")
      ? state.file.mimetype
      : "image/png";

    const userPrompt =
      state.prompt && state.prompt.trim().length > 0
        ? state.prompt
        : "Summarize what this image shows clearly and concisely.";

    const messages = [
      new SystemMessage(SYSTEM_PROMPT),
      new HumanMessage({
        content: [
          { type: "text", text: userPrompt },
          {
            type: "image_url",
            // @langchain/google-genai expects a plain base64 data-URI STRING here,
            // not { url: "..." } — that's OpenAI's format and gets silently dropped
            // by the Gemini integration, which is why the model said "no image".
            image_url: `data:${mimeType};base64,${base64Image}`,
          },
        ],
      }),
    ];

    const response = await invokeImageModel(llm, messages);

    console.log(
      `[imageAnalyzer] success file="${state.file.originalname || state.file.path}" mimetype=${mimeType}`,
    );

    return {
      ...state,
      agent: "imageAnalyzer",
      aiResponse: response.content,
      artifacts: [],
      error: null,
      routerMeta: {
        ...(state.routerMeta ?? {}),
        imageAnalyzerError: false,
      },
    };
  } catch (error) {
    console.error("[imageAnalyzer] fatal error:", error);

    return {
      ...state,
      agent: "imageAnalyzer",
      aiResponse: "I couldn't analyze that image. Please try again.",
      artifacts: [],
      error: error.message || "Image analysis failed",
      routerMeta: {
        ...(state.routerMeta ?? {}),
        imageAnalyzerError: true,
        errorStatus: error?.status ?? error?.statusCode ?? error?.code ?? null,
      },
    };
  } finally {
    if (state?.file?.path) {
      try {
        await fs.unlink(state.file.path);
        console.log(`[imageAnalyzer] temp file deleted: ${state.file.path}`);
      } catch (err) {
        if (err.code !== "ENOENT") {
          console.warn(
            `[imageAnalyzer] failed to delete temp file: ${err.message}`,
          );
        }
      }
    }
  }
};
