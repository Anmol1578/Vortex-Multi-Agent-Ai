import fs from "fs/promises";
import { PDFParse } from "pdf-parse";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { vectorStore } from "../config/vectorDb.js";
import { getModel } from "../config/llmModels.js";

/* -------------------------------------------------------------------------- */
/* SYSTEM PROMPT                                                              */
/* -------------------------------------------------------------------------- */

const SYSTEM_PROMPT = `You are a concise, accurate PDF assistant (ChatGPT/Claude style).

- Answer using ONLY the provided PDF context. If something isn't in the PDF, say so plainly.
- For summaries, give a 1-sentence overview followed by short, scannable bullet points with **bold** labels.
- For specific questions, answer directly and concisely; use \`inline code\` for technical terms or IDs.`;

/* -------------------------------------------------------------------------- */
/* TEMPORARY MODEL ERROR (same shape as imageAnalyzer.agent.js)              */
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

async function invokeModelWithRetry(llm, messages) {
  try {
    return await llm.invoke(messages);
  } catch (error) {
    if (!isTemporaryModelError(error)) {
      throw error;
    }

    console.warn("[pdfRag] transient error, retrying once:", error.message);
    await new Promise((resolve) => setTimeout(resolve, 1500));

    return await llm.invoke(messages);
  }
}

/* -------------------------------------------------------------------------- */
/* PDF RAG AGENT                                                              */
/* -------------------------------------------------------------------------- */

export const pdfRag = async (state) => {
  let collectionName = null;
  let store = null;

  try {
    if (!state?.file?.path) {
      throw new Error("No PDF file found on state.file.path");
    }

    const promptText =
      state.prompt && state.prompt.trim().length > 0
        ? state.prompt.trim()
        : "Summarize this PDF clearly and concisely.";

    // 1. Read + parse the PDF
    const buffer = await fs.readFile(state.file.path);
    const pdf = new PDFParse({ data: buffer });
    const result = await pdf.getText();
    await pdf.destroy?.();
    const text = result?.text;

    if (!text || text.trim().length === 0) {
      throw new Error(
        "No extractable text found in PDF (it may be scanned/image-only)",
      );
    }

    // 2. Split into chunks
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });
    const docs = await splitter.createDocuments([text]);

    // 3. For short PDFs (e.g. resumes) or full-document summaries, use the
    //    document chunks directly so nothing is missed by top-k retrieval.
    //    For larger PDFs, embed into Qdrant and retrieve relevant chunks,
    //    falling back to leading chunks if Qdrant is unavailable.
    const isSummaryRequest = /\b(summari[sz]e|summary|overview|highlights)\b/i.test(
      promptText,
    );

    let context = "";
    if (docs.length <= 6 || isSummaryRequest) {
      context = docs
        .slice(0, 10)
        .map((d) => d.pageContent)
        .join("\n\n");
    } else {
      try {
        collectionName = `pdf-${Date.now()}`;
        store = await vectorStore(docs, collectionName);
        const relevantDocs = await store.similaritySearch(promptText, 5);
        context = relevantDocs.map((d) => d.pageContent).join("\n\n");
      } catch (qdrantErr) {
        console.warn(
          "[pdfRag] Qdrant unavailable, falling back to direct chunks:",
          qdrantErr.message,
        );
        context = docs
          .slice(0, 8)
          .map((d) => d.pageContent)
          .join("\n\n");
      }
    }

    // 4. Ask the LLM, grounded in the PDF context
    const llm = getModel("pdf-rag");

    const messages = [
      new SystemMessage(SYSTEM_PROMPT),
      new HumanMessage(
        `Context from the PDF:\n"""\n${context}\n"""\n\nQuestion: ${promptText}`,
      ),
    ];

    const response = await invokeModelWithRetry(llm, messages);

    console.log(
      `[pdfRag] success file="${state.file.originalname || state.file.path}" chunks=${docs.length}`,
    );

    return {
      ...state,
      agent: "pdfRag",
      aiResponse: response.content,
      artifacts: [],
      error: null,
      routerMeta: {
        ...(state.routerMeta ?? {}),
        pdfRagError: false,
      },
    };
  } catch (error) {
    console.error("[pdfRag] fatal error:", error);

    return {
      ...state,
      agent: "pdfRag",
      aiResponse: "I couldn't read or search that PDF. Please try again.",
      artifacts: [],
      error: error.message || "PDF RAG failed",
      routerMeta: {
        ...(state.routerMeta ?? {}),
        pdfRagError: true,
        errorStatus: error?.status ?? error?.statusCode ?? error?.code ?? null,
      },
    };
  } finally {
    // Clean up the uploaded temp PDF
    if (state?.file?.path) {
      try {
        await fs.unlink(state.file.path);
        console.log(`[pdfRag] temp file deleted: ${state.file.path}`);
      } catch (err) {
        if (err.code !== "ENOENT") {
          console.warn(`[pdfRag] failed to delete temp file: ${err.message}`);
        }
      }
    }

    // Clean up the per-request Qdrant collection so they don't accumulate.
    // QdrantVectorStore exposes the underlying client — guard defensively
    // since this is a nice-to-have, not critical-path.
    if (store?.client && collectionName) {
      try {
        await store.client.deleteCollection(collectionName);
        console.log(`[pdfRag] collection deleted: ${collectionName}`);
      } catch (err) {
        console.warn(
          `[pdfRag] failed to delete collection ${collectionName}: ${err.message}`,
        );
      }
    }
  }
};
