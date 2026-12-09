import { signInWithPopup } from "firebase/auth";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { auth, googleProvider } from "../../utils/firebase";
import api from "../../utils/axios";
import { setUserdata } from "../redux/userSlice";
import {
  ArrowRight,
  AlertCircle,
  Loader2,
  MessageSquare,
  Globe,
  Code2,
  FileText,
  BookOpen,
  Presentation,
  Image as ImageIcon,
  ScanEye,
  CheckCircle2,
  GitBranch,
  FolderOpen,
  Plus,
  Copy,
  Check,
  ChevronDown,
  Send,
  Paperclip,
  Sparkles,
  RotateCcw,
  Cpu,
} from "lucide-react";

const SPECIALISTS = [
  {
    id: "coding",
    name: "Coding",
    tag: "DeepSeek + Gemini",
    icon: Code2,
    prompt: "Create an Express sliding-window rate limiter backed by Redis.",
    thinking: "Detected backend code synthesis request. Routing to coding node.",
    toolCall: "router.select({ agent: 'coding', fallback: 'gemini' })",
    resultTitle: "rateLimiter.js",
    resultMeta: "Interactive Code · 28 lines",
    resultBody:
      "Generated sliding-window middleware using Redis ZREMRANGEBYSCORE and ZCARD with clean error handling.",
    codeSnippet: `export async function rateLimit(redis, key, limit = 30) {
  const now = Date.now();
  await redis.zremrangebyscore(key, 0, now - 60000);
  const count = await redis.zcard(key);
  if (count >= limit) return false;
  await redis.zadd(key, now, String(now));
  return true;
}`,
  },
  {
    id: "search",
    name: "Web Search",
    tag: "Groq + Tavily",
    icon: Globe,
    prompt: "What are the key updates in Node.js 22 LTS?",
    thinking: "Query requires live web verification. Dispatching to search + chat.",
    toolCall: "tavily.search('Node.js 22 LTS release notes', { maxResults: 5 })",
    resultTitle: "Live Web Synthesis",
    resultMeta: "5 cited sources · 310ms",
    resultBody:
      "Node.js 22 LTS ships with V8 12.4, native require() for synchronous ESM graphs, and an enabled WebSocket client.",
    codeSnippet: `sources: [
  "nodejs.org/en/blog/release/v22.0.0",
  "v8.dev/blog/v8-release-124"
]`,
  },
  {
    id: "pdfRag",
    name: "PDF RAG",
    tag: "Gemini + Qdrant",
    icon: BookOpen,
    prompt: "Summarize the SLA uptime terms from contract.pdf.",
    thinking: "PDF attachment detected. Querying Qdrant vector collection.",
    toolCall: "qdrant.search('contract_pdf', { topK: 6, threshold: 0.82 })",
    resultTitle: "Grounded Document Answer",
    resultMeta: "6 sections matched",
    resultBody:
      "Section 4.2 guarantees 99.95% monthly uptime with automatic service credits if downtime exceeds 21.6 minutes.",
    codeSnippet: `matches: [
  { page: 4, section: "4.2 SLA", relevance: "91%" },
  { page: 5, section: "4.3 Credits", relevance: "86%" }
]`,
  },
  {
    id: "ppt",
    name: "Slide Deck",
    tag: "Groq + pptxgenjs",
    icon: Presentation,
    prompt: "Build an 8-slide Q4 architecture review deck.",
    thinking: "Presentation request detected. Compiling slides via pptxgenjs.",
    toolCall: "pptAgent.buildDeck({ slides: 8, uploadS3: true })",
    resultTitle: "q4-architecture-review.pptx",
    resultMeta: "8 slides · Ready to download",
    resultBody:
      "Created an 8-slide deck covering project overview, key metrics, architecture, and Q1 roadmap.",
    codeSnippet: `presentation: {
  title: "Q4 Architecture Review",
  slides: 8,
  format: "PowerPoint (.pptx)"
}`,
  },
  {
    id: "pdf",
    name: "PDF Export",
    tag: "Groq + pdfkit",
    icon: FileText,
    prompt: "Export this incident postmortem as a formatted PDF.",
    thinking: "Document generation requested. Rendering PDF via pdfkit.",
    toolCall: "pdfAgent.render({ template: 'report', uploadS3: true })",
    resultTitle: "incident-postmortem.pdf",
    resultMeta: "2 pages · Ready to download",
    resultBody:
      "Formatted the timeline, root cause, and action items into a clean, downloadable PDF.",
    codeSnippet: `document: {
  title: "Incident Postmortem",
  pages: 2,
  format: "PDF (.pdf)"
}`,
  },
  {
    id: "vision",
    name: "Vision",
    tag: "Gemini + Flux",
    icon: ImageIcon,
    prompt: "Minimalist isometric diagram of a distributed message queue.",
    thinking: "Image generation intent detected. Engineering prompt for Flux.",
    toolCall: "visionAgent.generate({ model: 'flux', size: '1536x1536' })",
    resultTitle: "queue-diagram.png",
    resultMeta: "1536 × 1536 · High-res PNG",
    resultBody:
      "Generated a high-resolution isometric illustration ready to preview or download.",
    codeSnippet: `image: {
  style: "Isometric minimalist",
  dimensions: "1536 × 1536",
  format: "PNG"
}`,
  },
  {
    id: "imageAnalyzer",
    name: "Image QA",
    tag: "Gemini Multimodal",
    icon: ScanEye,
    prompt: "Extract the stack trace from this terminal screenshot.",
    thinking: "Image attachment detected. Running multimodal OCR analysis.",
    toolCall: "imageAnalyzer.inspect(imageBuffer, { mode: 'ocr' })",
    resultTitle: "Extracted Stack Trace",
    resultMeta: "Visual Text Extraction",
    resultBody:
      "Parsed the TypeError at auth.middleware.js:24 and highlighted the missing cookie header.",
    codeSnippet: `extracted: "TypeError: Cannot read properties of undefined (reading 'token') at protect (auth.middleware.js:24)"`,
  },
  {
    id: "chat",
    name: "Chat",
    tag: "Groq gpt-oss-120b",
    icon: MessageSquare,
    prompt: "Compare REST and gRPC for internal service communication.",
    thinking: "General reasoning prompt. Routing to default chat specialist.",
    toolCall: "chatAgent.invoke({ model: 'openai/gpt-oss-120b' })",
    resultTitle: "Direct Response",
    resultMeta: "Fast Reply",
    resultBody:
      "Compared HTTP/JSON ergonomics in REST against binary Protobuf contracts and streaming in gRPC.",
    codeSnippet: `route: { agent: "chat", fallback: "chat", latency: "18ms" }`,
  },
];

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.85.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.98v2.33A9 9 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.98A9 9 0 0 0 0 9c0 1.45.35 2.83.98 4.05l2.99-2.33z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .98 4.95l2.99 2.33C4.68 5.16 6.66 3.58 9 3.58z"
      />
    </svg>
  );
}

const AGENT_WORKFLOWS = [
  {
    id: "coding",
    name: "Coding",
    prompt: "Create an Express sliding-window rate limiter.",
    workflowTitle: "Coding workflow · 4 steps",
    steps: [
      "Identify backend code request and select Coding assistant",
      "Design sliding-window rate limit logic and edge-case checks",
      "Generate clean, runnable middleware file",
      "Attach interactive code preview in the workspace",
    ],
    summary:
      "Generated rateLimiter.js with clean error handling and opened it in the code preview.",
    deliverable: "rateLimiter.js",
    deliverableMeta: "Interactive Code · 28 lines",
  },
  {
    id: "search",
    name: "Web Search",
    prompt: "What are the newest updates in Node.js 22 LTS?",
    workflowTitle: "Web Search workflow · 4 steps",
    steps: [
      "Detect real-time information query and route to Web Search",
      "Fetch live articles and official release notes",
      "Cross-check key highlights across top sources",
      "Synthesize a clear answer with relevant visuals",
    ],
    summary:
      "Summarized the latest Node.js 22 LTS updates with cited references and 5 matching visuals.",
    deliverable: "Live Web Summary",
    deliverableMeta: "5 sources · 5 images",
  },
  {
    id: "pdfRag",
    name: "PDF Reading",
    prompt: "Summarize the key experience in this resume PDF.",
    workflowTitle: "PDF Reading workflow · 4 steps",
    steps: [
      "Detect attached PDF and extract document text",
      "Index and locate the most relevant sections",
      "Verify answers strictly against the uploaded file",
      "Format a concise, scannable summary",
    ],
    summary:
      "Extracted key roles, skills, and project highlights directly from the uploaded PDF.",
    deliverable: "Document Summary",
    deliverableMeta: "Grounded in uploaded PDF",
  },
  {
    id: "ppt",
    name: "Slide Deck",
    prompt: "Build an 8-slide Q4 product review presentation.",
    workflowTitle: "Slide Deck workflow · 4 steps",
    steps: [
      "Understand presentation topic and target slide count",
      "Outline title, key metrics, architecture, and roadmap slides",
      "Generate a formatted PowerPoint (.pptx) deck",
      "Deliver a ready-to-download presentation link",
    ],
    summary:
      "Created an 8-slide Q4 presentation ready to download and share.",
    deliverable: "q4-product-review.pptx",
    deliverableMeta: "8 slides · Ready to download",
  },
  {
    id: "vision",
    name: "Image Creation",
    prompt: "Minimalist isometric diagram of a message queue.",
    workflowTitle: "Image Creation workflow · 3 steps",
    steps: [
      "Expand the request into a detailed visual description",
      "Render a high-resolution image matching the style",
      "Attach the finished image to the conversation",
    ],
    summary:
      "Created a 1536×1536 isometric illustration ready to preview or download.",
    deliverable: "queue-diagram.png",
    deliverableMeta: "1536 × 1536 · High-res PNG",
  },
];

const FAQS = [
  {
    q: "How does Vortex-Ai pick the right assistant for my request?",
    a: "Just type what you need or attach a file. Vortex-Ai automatically detects whether you're writing code, searching the web, summarizing a PDF, building slides, or generating an image—no manual mode switching required.",
  },
  {
    q: "Do I get free credits when I sign in?",
    a: "Yes. Every new account starts with 100 free credits so you can test chat, live search, code previews, document Q&A, and image generation right away.",
  },
  {
    q: "What file types can I upload?",
    a: "You can upload PDF documents to ask questions or summarize their contents, and images to extract text, read screenshots, or analyze visuals.",
  },
  {
    q: "Can I download the PDFs, slide decks, and images Vortex creates?",
    a: "Yes. Any PDF report, PowerPoint presentation, or generated image is ready to preview and download directly from your conversation.",
  },
];

function ArtifactVisualPreview({ active }) {
  if (active.id === "coding") {
    return (
      <div className="rounded-lg border border-slate-200/75 bg-slate-50/80 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-800">Rate Limiter Status</span>
          <span className="rounded-full bg-[#3B8B68]/10 px-2 py-0.5 text-[10px] font-semibold text-[#3B8B68]">
            Active
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
          <div className="h-full w-2/3 rounded-full bg-[#3B8B68]" />
        </div>
        <div className="flex justify-between text-[11px] text-slate-500">
          <span>20 / 30 requests used</span>
          <span>60s window</span>
        </div>
      </div>
    );
  }

  if (active.id === "search") {
    return (
      <div className="space-y-2">
        {[
          { title: "Node.js v22.0.0 Release Notes", domain: "nodejs.org" },
          { title: "V8 Engine 12.4 Highlights", domain: "v8.dev" },
        ].map((src) => (
          <div
            key={src.domain}
            className="flex items-center justify-between rounded-lg border border-slate-200/75 bg-slate-50/70 px-3 py-2 text-xs"
          >
            <span className="font-medium text-slate-800 truncate">{src.title}</span>
            <span className="text-[11px] text-[#3B8B68] shrink-0 ml-2">{src.domain}</span>
          </div>
        ))}
      </div>
    );
  }

  if (active.id === "pdfRag") {
    return (
      <div className="space-y-2">
        {[
          { sec: "Page 4 · Section 4.2 SLA", score: "91% match" },
          { sec: "Page 5 · Section 4.3 Credits", score: "86% match" },
        ].map((m) => (
          <div
            key={m.sec}
            className="flex items-center justify-between rounded-lg border border-slate-200/75 bg-slate-50/70 px-3 py-2 text-xs"
          >
            <span className="text-slate-800 font-medium">{m.sec}</span>
            <span className="rounded-full bg-[#3B8B68]/10 px-2 py-0.5 text-[10px] font-semibold text-[#3B8B68]">
              {m.score}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (active.id === "ppt") {
    return (
      <div className="grid grid-cols-2 gap-2">
        {["01 Overview", "02 Key Metrics", "03 Architecture", "04 Roadmap"].map(
          (slide) => (
            <div
              key={slide}
              className="rounded-lg border border-slate-200/75 bg-slate-50/80 p-2.5 text-[11px] font-medium text-slate-700"
            >
              <div className="h-1.5 w-8 rounded bg-[#3B8B68]/40 mb-2" />
              {slide}
            </div>
          ),
        )}
      </div>
    );
  }

  if (active.id === "pdf") {
    return (
      <div className="rounded-lg border border-slate-200/75 bg-slate-50/70 p-3.5 space-y-2">
        <div className="text-xs font-semibold text-slate-700">
          Incident Postmortem — Summary
        </div>
        <div className="space-y-1.5">
          <div className="h-2 w-full rounded bg-slate-200" />
          <div className="h-2 w-5/6 rounded bg-slate-200" />
          <div className="h-2 w-2/3 rounded bg-slate-200" />
        </div>
      </div>
    );
  }

  if (active.id === "vision") {
    return (
      <div className="rounded-lg border border-slate-200/75 bg-gradient-to-br from-emerald-50 via-white to-slate-100 p-4 flex flex-col items-center justify-center text-center min-h-[104px]">
        <ImageIcon className="h-6 w-6 text-[#3B8B68] mb-1.5" />
        <span className="text-xs font-medium text-slate-800">
          Isometric Queue Diagram
        </span>
        <span className="text-[11px] text-slate-500">1536 × 1536 PNG</span>
      </div>
    );
  }

  if (active.id === "imageAnalyzer") {
    return (
      <div className="rounded-lg border border-slate-200/75 bg-slate-50/70 p-3 text-xs text-slate-700 space-y-1">
        <div className="font-semibold text-slate-700">Extracted Text</div>
        <p className="font-mono text-[11px] text-rose-600">
          TypeError: Cannot read properties of undefined (reading &apos;token&apos;)
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 text-xs">
      <div className="rounded-lg border border-slate-200/75 bg-slate-50/70 p-2.5">
        <div className="font-semibold text-slate-700">REST</div>
        <p className="mt-0.5 text-[11px] text-slate-500">Human-readable JSON</p>
      </div>
      <div className="rounded-lg border border-slate-200/75 bg-slate-50/70 p-2.5">
        <div className="font-semibold text-slate-700">gRPC</div>
        <p className="mt-0.5 text-[11px] text-slate-500">Binary Protobuf stream</p>
      </div>
    </div>
  );
}

function BackendWakeOverlay({ visible }) {
  const [msgIndex, setMsgIndex] = useState(0);
  const messages = [
    "Service is starting soon...",
    "Waking up the backend...",
    "Contacting the server...",
    "Almost there...",
  ];

  useEffect(() => {
    if (!visible) return;
    const t = setInterval(() => {
      setMsgIndex((i) => (i + 1) % messages.length);
    }, 2500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-[#F7F6F2]/90 backdrop-blur-md motion-safe:animate-[fadeUp_0.3s_ease-out_both]">
      <div className="w-full max-w-sm mx-4 rounded-2xl border border-white/80 glass-panel shadow-[0_25px_65px_-15px_rgba(20,21,26,0.2)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-black/[0.06] bg-white/40 flex items-center gap-2 font-[IBM_Plex_Mono,monospace] text-xs text-black/70 font-semibold tracking-wider uppercase">
          <span className="relative flex w-2 h-2">
            <span className="absolute inset-0 rounded-full bg-[#1E7A56] motion-safe:animate-[blink_1s_ease-in-out_infinite]" />
            <span className="relative w-2 h-2 rounded-full bg-[#1E7A56]" />
          </span>
          BOOTING_SESSION
        </div>
        <div className="p-7 flex flex-col items-center gap-5">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-[#1E7A56]/20" />
            <div className="absolute inset-0 rounded-full border-2 border-t-[#1E7A56] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
            <Cpu size={22} className="text-[#1E7A56]" />
          </div>
          <p className="font-[IBM_Plex_Mono,monospace] text-[12px] text-black/60 text-center min-h-[16px] tracking-tight">
            {messages[msgIndex]}
          </p>
          <div className="w-full h-[3px] rounded-full bg-black/[0.06] overflow-hidden">
            <div className="h-full w-1/3 rounded-full bg-[#1E7A56] motion-safe:animate-[loaderSlide_1.4s_ease-in-out_infinite]" />
          </div>
          <p className="font-[IBM_Plex_Mono,monospace] text-[9.5px] text-black/35 tracking-wider uppercase text-center leading-relaxed">
            First cold start can take up to a minute, please wait
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [loading, setLoading] = useState(false);
  const [authPhase, setAuthPhase] = useState("idle");
  const [error, setError] = useState("");
  const [activeId, setActiveId] = useState("coding");
  const [workflowId, setWorkflowId] = useState("coding");
  const [workflowExpanded, setWorkflowExpanded] = useState(true);
  const [artifactTab, setArtifactTab] = useState("preview"); // "preview" | "code"
  const [showThinking, setShowThinking] = useState(true);
  const [copied, setCopied] = useState(false);

  const active =
    SPECIALISTS.find((s) => s.id === activeId) || SPECIALISTS[0];
  const activeWorkflow =
    AGENT_WORKFLOWS.find((w) => w.id === workflowId) || AGENT_WORKFLOWS[0];

  const handleCopyArtifact = () => {
    navigator.clipboard?.writeText(active.codeSnippet).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  /* -------------------------------------------------------------------------
     AUTHENTICATION LOGIC
  ------------------------------------------------------------------------- */
  const loginWithRetry = async (
    token,
    { maxAttempts = 5, baseDelay = 6000 } = {},
  ) => {
    let attempt = 0;
    while (attempt < maxAttempts) {
      try {
        const { data } = await api.post(
          "/api/auth/login",
          { token },
          { timeout: 10000 },
        );
        return data;
      } catch (err) {
        attempt += 1;
        const status = err?.response?.status;
        const isColdStart =
          !status || status === 502 || status === 503 || status === 504;
        if (!isColdStart || attempt >= maxAttempts) throw err;
        await new Promise((r) => setTimeout(r, baseDelay));
      }
    }
  };

  const googleLogin = async () => {
    setError("");
    setLoading(true);
    setAuthPhase("popup");

    // Fire-and-forget: ping Gateway, Auth, Chat, Agent, and Billing directly
    // and independently as soon as the button is clicked, instead of relying
    // on each service being woken as a side effect of the gateway proxy.
    // mode: "no-cors" means we can't read the response (these services have
    // no CORS headers for direct browser calls) but the request still
    // reaches Render and still wakes the container - we only care that it
    // was sent, not what it returns.
    const servicesToWake = [
      {
        name: "gateway",
        url: import.meta.env.VITE_SERVER_URL || "http://localhost:8000",
      },
      { name: "auth", url: import.meta.env.VITE_AUTH_SERVICE_URL },
      { name: "chat", url: import.meta.env.VITE_CHAT_SERVICE_URL },
      { name: "agent", url: import.meta.env.VITE_AGENT_SERVICE_URL },
      { name: "billing", url: import.meta.env.VITE_BILLING_SERVICE_URL },
    ];

    servicesToWake.forEach(({ url }) => {
      if (!url) return;
      fetch(url, { mode: "no-cors" }).catch(() => {});
    });

    try {
      const result = await signInWithPopup(auth, googleProvider);
      const token = await result.user.getIdToken();

      setAuthPhase("waking");
      const data = await loginWithRetry(token);

      if (!data?.user) {
        throw new Error(
          "Authentication failed. User information was not returned.",
        );
      }

      dispatch(setUserdata(data.user));
      setAuthPhase("idle");
      navigate("/dashboard");
    } catch (err) {
      console.error("Google authentication failed:", err);
      setAuthPhase("error");

      if (err.code === "auth/popup-closed-by-user") {
        setError("Sign-in was cancelled before completion.");
      } else if (err.code === "auth/network-request-failed") {
        setError(
          "Network error. Please check your internet connection and try again.",
        );
      } else if (
        err.code === "auth/invalid-continue-uri" ||
        err.code === "auth/unauthorized-domain"
      ) {
        setError(
          "This domain is not authorized in Firebase. Open the app at http://localhost:5173 or add this domain in Firebase Console.",
        );
      } else if (err.response?.status === 401) {
        setError("Authentication failed. Please sign in again.");
      } else {
        setError("We couldn't reach the server. Please try again in a moment.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBFB] text-slate-700 selection:bg-[#3B8B68]/15 selection:text-[#3B8B68]">
      {/* ===================================================================
          AGENTA-STYLE TOP NAVIGATION
      =================================================================== */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/favicon.svg"
              alt="Vortex-Ai logo"
              className="h-8 w-8 rounded-lg object-contain"
            />
            <span className="text-base font-bold tracking-tight text-slate-700">
              Vortex-Ai
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-500">
            <a href="#workspace" className="hover:text-slate-700 transition-colors">
              Workspace
            </a>
            <a href="#features" className="hover:text-slate-700 transition-colors">
              Features
            </a>
            <a href="#workflows" className="hover:text-slate-700 transition-colors">
              Workflows
            </a>
            <a href="#templates" className="hover:text-slate-700 transition-colors">
              Agents
            </a>
            <a href="#faq" className="hover:text-slate-700 transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={googleLogin}
              disabled={loading}
              className="hidden sm:inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-50 cursor-pointer"
            >
              Sign in
            </button>
            <button
              onClick={googleLogin}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-[#47997F] border border-[#4FA68B] px-4 py-2 text-sm font-medium text-white hover:bg-[#4FA68B] transition-colors disabled:opacity-50 cursor-pointer"
            >
              <span>{loading ? "Connecting..." : "Get started"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* =================================================================
            HERO SECTION (Agenta-style Centered Copy + Workspace Preview)
        ================================================================= */}
        <section className="bg-gradient-to-b from-slate-50/70 to-white pt-16 pb-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/75 bg-white px-3.5 py-1 text-xs font-medium text-slate-500 shadow-2xs">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3B8B68]" />
                <span>Multi-Agent AI Workspace · 8 Specialists</span>
              </div>

              <h1 className="mt-6 text-4xl sm:text-5xl md:text-[56px] font-extrabold tracking-tight text-slate-700 leading-[1.08]">
                Build and run agents in one{" "}
                <span className="text-[#3B8B68]">collaborative workspace</span>
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg text-slate-500 leading-relaxed">
                Ask a question or drop in a file. Vortex understands what you
                need and hands it to the right specialist—whether you&apos;re
                writing code, researching the web, reading a PDF, building
                slides, or creating images.
              </p>

              {/* Primary Google Sign-In CTA */}
              <div className="mt-8 flex flex-col items-center gap-3">
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={googleLogin}
                    disabled={loading}
                    className="inline-flex items-center gap-3 rounded-xl bg-[#47997F] border border-[#4FA68B] px-6 py-3.5 text-sm font-semibold text-white shadow-2xs hover:bg-[#4FA68B] active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white">
                        <GoogleMark />
                      </span>
                    )}
                    <span>
                      {loading
                        ? authPhase === "waking"
                          ? "Waking backend services..."
                          : "Waiting for Google..."
                        : "Continue with Google"}
                    </span>
                    {!loading && <ArrowRight className="h-4 w-4" />}
                  </button>

                  <a
                    href="#templates"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200/75 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Explore 8 agents
                  </a>
                </div>

                {error && (
                  <div className="mt-2 flex max-w-md items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-left text-xs text-rose-700">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="mt-2 flex flex-wrap items-center justify-center gap-5 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#3B8B68]" />
                    Free starter credits
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#3B8B68]" />
                    Instant Google sign-in
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#3B8B68]" />
                    Code, docs &amp; visuals in one place
                  </span>
                </div>
              </div>
            </div>

            {/* =============================================================
                CHATGPT + CLAUDE INSPIRED WORKSPACE PREVIEW (#workspace)
                Sidebar + Conversational Canvas + Artifacts Panel
            ============================================================= */}
            <div
              id="workspace"
              className="mt-14 overflow-hidden rounded-2xl border border-slate-200/75 bg-white shadow-[0_24px_60px_-15px_rgba(15,23,42,0.08)]"
            >
              <div className="grid lg:grid-cols-12 min-h-[480px]">
                {/* Left Sidebar (ChatGPT / Claude style) */}
                <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200/80 bg-[#F9FAFB] p-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between px-1.5 pb-3">
                      <div className="flex items-center gap-2">
                        <img
                          src="/favicon.svg"
                          alt="Vortex-Ai logo"
                          className="h-6 w-6 rounded-md object-contain"
                        />
                        <span className="text-xs font-semibold text-slate-700">
                          Vortex-Ai
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveId("chat")}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200/75 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 shadow-2xs cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        New chat
                      </button>
                    </div>

                    <div className="px-2 pt-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Recent Threads
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-0.5">
                      {SPECIALISTS.map((item) => {
                        const Icon = item.icon;
                        const isSelected = item.id === active.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setActiveId(item.id)}
                            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-slate-200/70 font-medium text-slate-700"
                                : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                            }`}
                          >
                            <Icon
                              className={`h-3.5 w-3.5 shrink-0 ${
                                isSelected ? "text-[#3B8B68]" : "text-slate-400"
                              }`}
                            />
                            <span className="truncate">{item.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="hidden lg:flex items-center justify-between border-t border-slate-200/75/80 pt-3 mt-3 px-2 text-[11px] text-slate-500">
                    <span className="font-medium text-slate-700">Smart Routing</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#3B8B68]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#3B8B68]" />
                      Active
                    </span>
                  </div>
                </div>

                {/* Center Chat Canvas (Claude / ChatGPT style) */}
                <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200/75/90 bg-white flex flex-col justify-between">
                  {/* Top model selector bar */}
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                    <div className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors">
                      <span>Vortex</span>
                      <span className="font-normal text-slate-400">·</span>
                      <span className="text-[#3B8B68]">{active.name}</span>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                    <span className="text-[11px] text-slate-400">
                      Auto-selected
                    </span>
                  </div>

                  {/* Conversation Area */}
                  <div className="flex-1 p-5 space-y-5">
                    {/* User Prompt (ChatGPT / Claude soft pill) */}
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl bg-[#F4F4F5] px-4 py-2.5 text-[13px] text-slate-700 leading-relaxed">
                        {active.prompt}
                      </div>
                    </div>

                    {/* Assistant Turn */}
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#3B8B68] text-white">
                        <Sparkles className="h-3.5 w-3.5" />
                      </div>

                      <div className="flex-1 min-w-0 space-y-3">
                        {/* Claude-style collapsible thinking/routing pill */}
                        <div>
                          <button
                            type="button"
                            onClick={() => setShowThinking((v) => !v)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            <span>Selected {active.name} assistant</span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 transition-transform ${
                                showThinking ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                          {showThinking && (
                            <div className="mt-2 border-l-2 border-slate-200/75 pl-3 text-xs text-slate-500">
                              <p>{active.thinking}</p>
                            </div>
                          )}
                        </div>

                        {/* Clean prose directly on white */}
                        <p className="text-[13px] sm:text-sm text-slate-700 leading-relaxed">
                          {active.resultBody}
                        </p>

                        {/* Claude-style Inline Artifact Pill */}
                        <button
                          type="button"
                          onClick={() => setArtifactTab("preview")}
                          className="w-full flex items-center justify-between rounded-xl border border-slate-200/75 bg-slate-50/70 px-3.5 py-2.5 text-left hover:bg-slate-100/70 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/75 bg-white text-[#3B8B68]">
                              <FolderOpen className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-700 truncate">
                                {active.resultTitle}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {active.resultMeta}
                              </div>
                            </div>
                          </div>
                          <span className="text-xs font-medium text-[#3B8B68] shrink-0">
                            View
                          </span>
                        </button>

                        {/* Subtle ChatGPT/Claude action row */}
                        <div className="flex items-center gap-3 pt-0.5 text-slate-400">
                          <button
                            type="button"
                            onClick={handleCopyArtifact}
                            className="hover:text-slate-700 transition-colors cursor-pointer"
                            title="Copy"
                          >
                            {copied ? (
                              <Check className="h-3.5 w-3.5 text-[#3B8B68]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const idx = SPECIALISTS.findIndex(
                                (s) => s.id === active.id,
                              );
                              setActiveId(
                                SPECIALISTS[(idx + 1) % SPECIALISTS.length].id,
                              );
                            }}
                            className="hover:text-slate-700 transition-colors cursor-pointer"
                            title="Switch example"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ChatGPT / Claude Composer Bar */}
                  <div className="p-4 pt-2">
                    <div
                      onClick={googleLogin}
                      className="rounded-2xl border border-slate-200/75 bg-white px-3.5 py-2.5 shadow-2xs hover:border-slate-300 transition-colors cursor-pointer"
                    >
                      <div className="text-xs text-slate-400 pb-2">
                        Message Vortex or attach a PDF / image...
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
                            <Paperclip className="h-3.5 w-3.5" />
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                            Auto · {active.name}
                          </span>
                        </div>
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3B8B68] text-white">
                          <Send className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Artifact / Canvas Pane (Claude Artifacts style) */}
                <div className="lg:col-span-4 bg-[#FAFAFA] flex flex-col justify-between">
                  {/* Artifact Header with Preview/Code Toggle */}
                  <div className="flex items-center justify-between border-b border-slate-200/75/90 bg-white px-4 py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-semibold text-slate-700 truncate">
                        {active.resultTitle}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="inline-flex rounded-lg border border-slate-200/75 bg-slate-50 p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setArtifactTab("preview")}
                          className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                            artifactTab === "preview"
                              ? "bg-[#FAFBFB] text-slate-700 shadow-2xs"
                              : "text-slate-500 hover:text-slate-800"
                          }`}
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => setArtifactTab("code")}
                          className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                            artifactTab === "code"
                              ? "bg-[#FAFBFB] text-slate-700 shadow-2xs"
                              : "text-slate-500 hover:text-slate-800"
                          }`}
                        >
                          Code
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleCopyArtifact}
                        className="rounded-md border border-slate-200/75 bg-white p-1.5 text-slate-500 hover:text-slate-700 cursor-pointer"
                        title="Copy artifact"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-[#3B8B68]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Artifact Body (No clipped horizontal scrollbars!) */}
                  <div className="flex-1 p-4">
                    {artifactTab === "code" ? (
                      <pre className="rounded-xl border border-slate-200/75 bg-white p-4 font-mono text-[11px] leading-relaxed text-slate-800 whitespace-pre-wrap break-words">
                        {active.codeSnippet}
                      </pre>
                    ) : (
                      <div className="rounded-xl border border-slate-200/75 bg-white p-4 space-y-3 h-full flex flex-col justify-between">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="rounded-full bg-[#3B8B68]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#3B8B68]">
                              {active.name.toUpperCase()} OUTPUT
                            </span>
                            <span className="font-mono text-[11px] text-slate-400">
                              {active.resultMeta}
                            </span>
                          </div>

                          <h4 className="text-sm font-semibold text-slate-700">
                            {active.resultTitle}
                          </h4>

                          <p className="text-xs text-slate-500 leading-relaxed">
                            {active.resultBody}
                          </p>

                          <ArtifactVisualPreview active={active} />
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                          <span>{active.name} Workspace</span>
                          <span className="text-[#3B8B68] font-medium">
                            Ready
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            ALTERNATING FEATURE BLOCKS (#features — Agenta.ai style)
        ================================================================= */}
        <section id="features" className="border-t border-slate-200/75/80 py-20">
          <div className="mx-auto max-w-6xl px-6 space-y-20">
            {/* Block 1 */}
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#3B8B68]">
                  <GitBranch className="h-4 w-4" />
                  <span>SMART ROUTING</span>
                </div>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-700">
                  One conversation. Every capability.
                </h2>
                <p className="mt-3 text-base text-slate-500 leading-relaxed">
                  No mode switching or tool juggling. Ask in plain language or
                  attach a file, and Vortex automatically picks the best
                  specialist for the task.
                </p>
              </div>
              <div className="lg:col-span-7 rounded-2xl border border-slate-200/75 bg-slate-50 p-6">
                <div className="rounded-xl border border-slate-200/75 bg-white p-5 space-y-3">
                  <div className="text-xs font-medium text-slate-400">
                    Automatic Assistant Handoff
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                    <span>&ldquo;Summarize the key clauses in this PDF&rdquo;</span>
                    <span className="font-semibold text-[#3B8B68]">PDF Reader</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                    <span>&ldquo;Create a 6-slide launch presentation&rdquo;</span>
                    <span className="font-semibold text-[#3B8B68]">Slide Builder</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                    <span>&ldquo;Build a responsive pricing page&rdquo;</span>
                    <span className="font-semibold text-[#3B8B68]">Code Studio</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Block 2 */}
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 order-2 lg:order-1 rounded-2xl border border-slate-200/75 bg-slate-50 p-6">
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    { title: "Interactive Code", desc: "Preview working React and web components right next to your chat." },
                    { title: "Document Q&A", desc: "Upload PDFs and get clear, grounded answers in seconds." },
                    { title: "Reports & Slide Decks", desc: "Turn rough notes into polished PDFs and PowerPoint decks." },
                    { title: "Image Creation & Reading", desc: "Generate custom visuals or extract text from screenshots." },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-xl border border-slate-200/75 bg-white p-4"
                    >
                      <div className="text-sm font-semibold text-slate-700">
                        {item.title}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="lg:col-span-5 order-1 lg:order-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#3B8B68]">
                  <FolderOpen className="h-4 w-4" />
                  <span>BUILT-IN DELIVERABLES</span>
                </div>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-700">
                  Finished work, ready to use
                </h2>
                <p className="mt-3 text-base text-slate-500 leading-relaxed">
                  Go beyond plain text replies. Preview interactive code
                  side-by-side, ask questions about your documents, and download
                  ready-to-share reports, presentations, and images.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            PER-AGENT WORKFLOWS (#workflows)
        ================================================================= */}
        <section
          id="workflows"
          className="border-t border-slate-200/80 bg-[#FAFBFB] py-20"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              {/* Left: Explanation + Agent Workflow Selector */}
              <div className="lg:col-span-5 space-y-6">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#3B8B68]">
                    <GitBranch className="h-4 w-4" />
                    <span>TAILORED WORKFLOWS</span>
                  </div>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-700">
                    Every assistant runs its own workflow
                  </h2>
                  <p className="mt-3 text-base text-slate-500 leading-relaxed">
                    Instead of forcing every task through one generic path, each
                    specialist follows the exact steps needed—and shows you how
                    it got there.
                  </p>
                </div>

                <div className="space-y-2">
                  {AGENT_WORKFLOWS.map((wf) => {
                    const isSelected = wf.id === activeWorkflow.id;
                    return (
                      <button
                        key={wf.id}
                        type="button"
                        onClick={() => {
                          setWorkflowId(wf.id);
                          setWorkflowExpanded(true);
                        }}
                        className={`w-full flex items-center justify-between rounded-xl border px-4 py-3 text-left text-xs transition-all cursor-pointer ${
                          isSelected
                            ? "border-[#3B8B68]/40 bg-white text-slate-800 shadow-2xs"
                            : "border-slate-200/75 bg-white/60 text-slate-500 hover:bg-white hover:text-slate-700"
                        }`}
                      >
                        <span className="font-semibold">{wf.name}</span>
                        <span
                          className={`text-[11px] ${
                            isSelected ? "text-[#3B8B68] font-medium" : "text-slate-400"
                          }`}
                        >
                          {wf.steps.length} steps
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Claude-style Collapsible Workflow Card */}
              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <span>Vortex</span>
                      <span className="font-normal text-slate-400">·</span>
                      <span className="text-[#3B8B68]">{activeWorkflow.name}</span>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                    <span className="text-[11px] text-slate-400">
                      Auto-selected
                    </span>
                  </div>

                  <div className="p-5 space-y-5">
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl bg-[#F4F4F5] px-4 py-2.5 text-[13px] text-slate-700">
                        {activeWorkflow.prompt}
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#3B8B68] text-white">
                        <Sparkles className="h-3.5 w-3.5" />
                      </div>

                      <div className="flex-1 min-w-0 space-y-3">
                        <button
                          type="button"
                          onClick={() => setWorkflowExpanded((v) => !v)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          <span>{activeWorkflow.workflowTitle}</span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform ${
                              workflowExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>

                        {workflowExpanded && (
                          <div className="border-l-2 border-slate-200 pl-3.5 space-y-2 text-xs text-slate-500">
                            {activeWorkflow.steps.map((step, i) => (
                              <div key={step} className="flex items-start gap-2">
                                <span className="font-mono text-[11px] text-[#3B8B68] shrink-0">
                                  0{i + 1}
                                </span>
                                <span>{step}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        <p className="text-[13px] sm:text-sm text-slate-600 leading-relaxed">
                          {activeWorkflow.summary}
                        </p>

                        <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-[#3B8B68]">
                              <FolderOpen className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-700 truncate">
                                {activeWorkflow.deliverable}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">
                                {activeWorkflow.deliverableMeta}
                              </div>
                            </div>
                          </div>
                          <span className="text-xs font-medium text-[#3B8B68] shrink-0">
                            Ready
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            AGENT TEMPLATES / SPECIALISTS GRID (#templates)
        ================================================================= */}
        <section
          id="templates"
          className="border-t border-slate-200/75/80 bg-slate-50/70 py-20"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl mb-10">
              <h2 className="text-3xl font-bold tracking-tight text-slate-700">
                Eight specialists working together
              </h2>
              <p className="mt-2 text-base text-slate-500">
                Click any assistant below to see how it handles your request
                inside the workspace.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SPECIALISTS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveId(item.id);
                      document
                        .getElementById("workspace")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="rounded-xl border border-slate-200/75 bg-white p-5 text-left transition-all hover:border-[#3B8B68]/50 hover:shadow-sm cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#3B8B68]/10 text-[#3B8B68]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="text-sm font-semibold text-slate-700">
                        {item.name}
                      </h3>
                      <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                        {item.resultBody}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* =================================================================
            FAQ SECTION (#faq)
        ================================================================= */}
        <section id="faq" className="border-t border-slate-200/80 bg-white py-20">
          <div className="mx-auto max-w-3xl px-6">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold tracking-tight text-slate-700">
                Frequently asked questions
              </h2>
              <p className="mt-2 text-base text-slate-500">
                Everything you need to know before getting started.
              </p>
            </div>

            <div className="space-y-3">
              {FAQS.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-xl border border-slate-200/80 bg-[#FAFBFB] px-5 py-4 transition-colors open:bg-white"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-700">
                    <span>{item.q}</span>
                    <Plus className="h-4 w-4 shrink-0 text-[#3B8B68] transition-transform duration-200 group-open:rotate-45" />
                  </summary>
                  <p className="mt-3 text-xs sm:text-sm text-slate-500 leading-relaxed">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* =================================================================
            BOTTOM CTA
        ================================================================= */}
        <section className="border-t border-slate-200/80 bg-slate-50/70 py-20">
          <div className="mx-auto max-w-3xl px-6 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-700">
              Ready to try Vortex?
            </h2>
            <p className="mt-3 text-base text-slate-500">
              Sign in with Google to chat, write code, research the web, and
              create documents and visuals in one workspace.
            </p>
            <button
              onClick={googleLogin}
              disabled={loading}
              className="mt-7 inline-flex items-center gap-3 rounded-xl bg-[#47997F] border border-[#4FA68B] px-6 py-3.5 text-sm font-semibold text-white shadow-2xs hover:bg-[#4FA68B] transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white">
                <GoogleMark />
              </span>
              <span>{loading ? "Signing in..." : "Continue with Google"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-[#F8FAFC]">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <img
                  src="/favicon.svg"
                  alt="Vortex-Ai logo"
                  className="h-6 w-6 rounded-md object-contain"
                />
                <span className="text-sm font-bold tracking-tight text-slate-700">
                  Vortex-Ai
                </span>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-slate-500">
                Built for calm, focused work — one prompt connects you to
                writing, research, coding, documents, slides, and visuals.
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-1 text-xs text-slate-500">
              <span className="text-[11px] text-slate-400">
                © {new Date().getFullYear()} Vortex-Ai · Thoughtful AI for everyday work
              </span>
            </div>
          </div>
        </div>
      </footer>

      <BackendWakeOverlay visible={authPhase === "waking"} />
    </div>
  );
}
