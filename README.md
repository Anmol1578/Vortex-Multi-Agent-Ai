<div align="center">

<img src="frontend/public/favicon.svg" alt="Vortex-Ai Logo" width="72" height="72" />

<h1>Vortex-Ai</h1>

<p><strong>Multi-Agent AI Orchestration Platform</strong></p>
<p><em>One prompt in. The right specialist agent out — automatically.</em></p>

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-3B8B68?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-14151A?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![LangGraph](https://img.shields.io/badge/LangGraph-StateGraph-3B8B68?style=for-the-badge&logo=langchain&logoColor=white)](https://www.langchain.com/langgraph)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-14151A?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis-Rate_Limit-3B8B68?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![License](https://img.shields.io/badge/License-ISC-14151A?style=for-the-badge)](#-license)

<br/>

[Overview](#-overview) · [Architecture](#-architecture) · [Agents](#-meet-the-agent-swarm) · [Quick Start](#-quick-start) · [Environment](#-environment-variables) · [API](#-api-surface)

</div>

---

## 🧭 Overview

**Vortex-Ai** is a microservice-based **multi-agent AI platform**. Instead of sending every request to a single generic model, Vortex runs an intelligent **LangGraph `StateGraph` router** in front of **eight specialist agents**—covering general chat, live web search, code & interactive UI generation, PDF creation, grounded PDF Q&A (RAG), PowerPoint slide decks, image generation, and visual analysis.

Every request flows through a single Express gateway with Firebase session authentication, Redis sliding-window rate limiting, atomic credit metering, real-time step-by-step workflow tracking, and a clean React workspace with a live Artifact Panel.

---

## ✨ Key Features

| Capability | Details |
|---|---|
| 🧠 **LLM + File-Type Router** | Classifies text prompts with Groq (`gpt-oss-120b`) and deterministically routes attached PDFs and images to the right specialist with structured `{ agent, fallback }` decisions. |
| 🕸️ **LangGraph Orchestration** | Explicit `StateGraph` (`router → credit → <specialist> → end`) streamed via `graph.stream(..., { streamMode: "updates" })`. |
| ⚡ **Live Step-by-Step Workflows** | Real-time node progress polled via `/api/agent/progress/:requestId` and rendered as an animated workflow card—plus collapsible per-message workflow summaries for coding tasks. |
| 🧩 **8 Specialist Agents** | `chat`, `search`, `coding`, `pdf`, `pdfRag`, `ppt`, `vision`, and `imageAnalyzer`—each paired with its own model, prompt strategy, and output pipeline. |
| 📚 **Grounded PDF Q&A (RAG)** | Extracts PDF text with `pdf-parse`, chunks with LangChain, embeds with Gemini, and retrieves via **Qdrant** (with automatic direct-chunk fallback for short documents & summaries). |
| 🖼️ **Artifacts & S3 Delivery** | Syntax-highlighted code (`react-syntax-highlighter`) and live previews in the Artifact Panel; generated PDFs, `.pptx` decks, and images delivered via 24-hour signed **AWS S3** URLs. |
| 💳 **Credits, Billing & Rate Limits** | Atomic credit deduction and **Redis** sliding-window rate limits per user/agent, wired end-to-end with **Razorpay** checkout (`Free`, `Starter`, `Pro`). |
| 🔐 **Firebase Auth Gateway** | Google Sign-In issues session cookies validated at the Express gateway before proxying downstream. |

---

## 🏗️ Architecture

Vortex is a **monorepo of independently deployable Node.js microservices**, fronted by a single API gateway and consumed by a React 19 SPA.

```mermaid
flowchart TB
    subgraph Client["🖥️ Frontend — React 19 + Vite + Redux Toolkit"]
        UI[Chat UI · Live Workflow Card · Artifact Panel · Billing Drawer]
    end

    subgraph Edge["🚪 API Gateway — Express"]
        GW[Auth Middleware → Proxy Router]
    end

    subgraph Services["⚙️ Backend Microservices"]
        AUTH[Auth Service<br/>Firebase Admin · MongoDB]
        CHAT[Chat Service<br/>Conversations & Messages · MongoDB]
        BILL[Billing Service<br/>Razorpay · Plans · Credits]
        AGENT[Agent Service<br/>🧠 LangGraph Brain]
    end

    subgraph Brain["🕸️ Agent Service — LangGraph StateGraph"]
        ROUTER{{LLM & File Router}}
        CREDIT[Credit & Rate Gate]
        A1[chat]
        A2[search + Tavily]
        A3[coding]
        A4[pdf generator]
        A5[pdfRag — Qdrant]
        A6[ppt generator]
        A7[vision — Flux]
        A8[imageAnalyzer]
    end

    subgraph Infra["🗄️ Infrastructure"]
        MONGO[(MongoDB)]
        REDIS[(Redis)]
        QDRANT[(Qdrant)]
        S3[(AWS S3)]
    end

    UI -->|REST + cookies| GW
    GW -->|/api/auth| AUTH
    GW -->|/api/chat| CHAT
    GW -->|/api/billing| BILL
    GW -->|/api/agent| AGENT

    AGENT --> ROUTER --> CREDIT
    CREDIT --> A1 & A2 & A3 & A4 & A5 & A6 & A7 & A8
    A2 --> A1

    AUTH & CHAT & BILL & AGENT --> MONGO
    CREDIT --> REDIS
    A5 --> QDRANT
    A4 & A6 & A7 --> S3
```

### Request Lifecycle

1. **Frontend** submits a prompt (+ optional file and `requestId`) to `/api/agent/chat` through the gateway, while polling `/api/agent/progress/:requestId` for live node updates.
2. **Gateway** verifies the Firebase session cookie (`protect` middleware) and forwards the user identity downstream.
3. **Agent Service** streams the LangGraph `StateGraph`:
   - `router` selects the target specialist (deterministically for files, or via Groq intent classification for text).
   - `credit` enforces Redis sliding-window rate limits and deducts credits atomically.
   - The chosen specialist executes and emits sub-steps (e.g., `coding` reports intent classification, file generation, and artifact attachment).
4. **Result** (`content`, `agent`, `artifacts`, `images`, `workflowSteps`, updated `credits`) is persisted to MongoDB and returned to the UI.

---

## 🐝 Meet the Agent Swarm

| Agent | Role | Backing Stack | Triggers On |
|---|---|---|---|
| 💬 `chat` | General conversation, writing, explanations, follow-ups | Groq `gpt-oss-120b` | Default agent & conversational follow-ups |
| 🔎 `search` | Live web lookup + 5 matching images | Groq + **Tavily** → `chat` | Current events, weather, prices, live docs |
| 💻 `coding` | Code generation, debugging, interactive UI artifacts | OpenRouter `deepseek-chat` (Gemini fallback) | Programming, APIs, DevOps, web UI |
| 📄 `pdf` | Generates brand-new downloadable PDFs | Groq → `pdfkit` → S3 | "Create/export a PDF", turning notes into documents |
| 📚 `pdfRag` | Grounded Q&A & summaries for uploaded PDFs | Gemini embeddings + **Qdrant** | Reading, summarizing, or querying an attached PDF |
| 📊 `ppt` | Builds downloadable `.pptx` slide decks | Groq → `pptxgenjs` → S3 | "Make a presentation / slides / deck" |
| 🎨 `vision` | Generates high-res images | Gemini prompt + **Pollinations Flux** → S3 | Image generation & visual concepts |
| 🖼️ `imageAnalyzer` | Reads, describes, and OCRs uploaded images | **Gemini** Multimodal | Visual Q&A & text extraction on attached images |

---

## 📁 Project Structure

```text
Vortex-Multi-Agent-Ai/
├── backend/
│   ├── docker-compose.yml            # Local Redis container (:6379)
│   ├── package.json                  # Shared backend dependencies (ioredis)
│   ├── shared/redis/                 # Shared Redis client
│   ├── gateway/                      # Single API entry point & auth guard
│   └── services/
│       ├── auth/                     # Firebase Admin + MongoDB user records
│       ├── chat/                     # Conversations & message history
│       ├── billing/                  # Razorpay orders, plans & verification
│       └── agent/                    # LangGraph StateGraph & 8 specialist agents
│           ├── agents/               # chat, search, coding, pdf, pdfRag, ppt, vision, imageAnalyzer, credit
│           ├── config/               # LLM clients, Qdrant, embeddings, S3, Redis limits, progress store
│           ├── controllers/          # /chat & /progress/:requestId handlers
│           └── graph/                # StateGraph definition, router, shared state
└── frontend/
    ├── public/                       # favicon.svg & static icons
    └── src/
        ├── pages/                    # Login (Agenta-inspired light UI) & Dashboard
        ├── components/               # Sidebar, ChatArea, MessageList, MessageBubble, ChatInput, ArtifactPanel, BillingDrawer
        ├── features/                 # API clients (auth, chat, agent, billing)
        └── redux/                    # Redux Toolkit slices (user, conversation, message)
```

---

## 🧰 Tech Stack

<table>
<tr>
<td valign="top" width="50%">

**Frontend**
- React 19 + Vite 8
- Redux Toolkit & React Router 7
- Tailwind CSS 4
- Motion (`framer-motion` / `motion`)
- Firebase Client Auth
- `react-markdown`, `remark-gfm`, `react-syntax-highlighter`
- `@codesandbox/sandpack-react`

</td>
<td valign="top" width="50%">

**Backend**
- Node.js (≥ 18) + Express 5
- LangGraph (`@langchain/langgraph`)
- LangChain (Groq, Google Gemini, OpenRouter, Qdrant, Tavily, Text Splitters)
- MongoDB + Mongoose
- Redis (`ioredis`)
- Firebase Admin & Razorpay
- AWS S3 (`@aws-sdk/client-s3`), `pdfkit`, `pdf-parse`, `pptxgenjs`

</td>
</tr>
</table>

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** ≥ 18
- **Docker Desktop** (for local Redis) — or a hosted Redis URL
- **MongoDB** (Atlas or local)
- **Qdrant** instance (cloud or self-hosted)
- **AWS S3** bucket
- API keys: **Groq**, **Google (Gemini)**, **OpenRouter**, **Tavily**, **Razorpay**, **Firebase** *(optional: **Pollinations** API key for higher image limits)*

### 1. Install Dependencies

```bash
git clone https://github.com/Anmol1578/Vortex-Multi-Agent-Ai.git
cd Vortex-Multi-Agent-Ai

npm install --prefix backend
npm install --prefix backend/gateway
npm install --prefix backend/services/auth
npm install --prefix backend/services/chat
npm install --prefix backend/services/billing
npm install --prefix backend/services/agent
npm install --prefix frontend
```

### 2. Start Redis

```bash
cd backend
docker compose up -d
```

### 3. Configure Environment Variables

Create a `.env` file in each service directory using the reference below (and place your Firebase Admin JSON at `backend/services/auth/serviceAccountKey.json` or set `FIREBASE_SERVICE_ACCOUNT_JSON`).

### 4. Run All Services

Run each service in its own terminal from the repository root:

```bash
cd backend/gateway          && npm run dev
cd backend/services/auth    && npm run dev
cd backend/services/chat    && npm run dev
cd backend/services/billing && npm run dev
cd backend/services/agent   && npm run dev
cd frontend                 && npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 🔑 Environment Variables

<details>
<summary><strong>Click to expand <code>.env</code> templates for all services</strong></summary>

#### `backend/gateway/.env`
```env
PORT=5000
FRONTEND_URL=http://localhost:5173
AUTH_SERVICE_URL=http://localhost:5001
CHAT_SERVICE_URL=http://localhost:5002
AGENT_SERVICE_URL=http://localhost:5003
BILLING_SERVICE_URL=http://localhost:5004
REDIS_URL=redis://localhost:6379
```

#### `backend/services/auth/.env`
```env
PORT=5001
MONGO_URI=mongodb+srv://...
REDIS_URL=redis://localhost:6379
# Optional if using backend/services/auth/serviceAccountKey.json locally:
FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}
```

#### `backend/services/chat/.env`
```env
PORT=5002
MONGO_URI=mongodb+srv://...
```

#### `backend/services/billing/.env`
```env
PORT=5004
MONGO_URI=mongodb+srv://...
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxx
```

#### `backend/services/agent/.env`
```env
PORT=5003
NODE_ENV=development
MONGO_URI=mongodb+srv://...
REDIS_URL=redis://localhost:6379
AUTH_SERVICE_URL=http://localhost:5001
CHAT_SERVICE_URL=http://localhost:5002

# LLM Providers
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxx
GOOGLE_API_KEY=AIzaSyxxxxxxxxxxxxxxxx
OPENROUTER_API_KEY=sk-or-xxxxxxxxxxxxxxxx

# RAG & Web Search
QDRANT_URL=https://xxxxxxxx.qdrant.io
QDRANT_API_KEY=xxxxxxxxxxxxxxxx
TAVILY_API_KEY=tvly-xxxxxxxxxxxxxxxx

# Optional: Pollinations API key (bypasses free IP cooldown)
POLLINATIONS_API_KEY=sk_xxxxxxxxxxxxxxxx

# AWS S3 Storage
AWS_ACCESS_KEY_ID=AKIAxxxxxxxxxxxxxxxx
AWS_SECRET_KEY=xxxxxxxxxxxxxxxx
AWS_REGION=ap-south-1
AWS_BUCKET_NAME=vortex-uploads
```

#### `frontend/.env`
```env
VITE_SERVER_URL=http://localhost:5000
VITE_AUTH_SERVICE_URL=http://localhost:5000/api/auth
VITE_CHAT_SERVICE_URL=http://localhost:5000/api/chat
VITE_AGENT_SERVICE_URL=http://localhost:5000/api/agent
VITE_BILLING_SERVICE_URL=http://localhost:5000/api/billing
VITE_FIREBASE_API_KEY=xxxxxxxxxxxxxxxx
VITE_RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
```

</details>

> ⚠️ **Never commit real `.env` files or service account JSON keys.**

---

## 💳 Credits & Plans

Credits are checked and deducted by the `credit` node before any specialist runs, paired with a **Redis sliding-window rate limiter** per user and per agent.

| Plan | Price / 30 days | Monthly Credits |
|---|---|---|
| **Free** | ₹0 | 100 |
| **Starter** | ₹399 | 500 |
| **Pro** | ₹999 | 1,200 |

---

## 🌐 API Surface

All routes pass through the **API Gateway** and (except `/api/auth/*` and `/api/warmup`) require a valid Firebase session cookie.

| Method | Route | Description |
|---|---|---|
| `*` | `/api/auth/*` | Google/Firebase login, logout, session management |
| `GET` | `/api/me` | Fetch currently authenticated user & credits |
| `GET` | `/api/warmup` | Ping downstream microservices awake |
| `*` | `/api/chat/*` | Conversation & message CRUD |
| `POST` | `/api/agent/chat` | Send prompt (+ optional file & `requestId`) into LangGraph |
| `GET` | `/api/agent/progress/:requestId` | Poll real-time LangGraph node & sub-step workflow progress |
| `*` | `/api/billing/*` | Create Razorpay orders & verify payments |

---

## 📜 License

Distributed under the **ISC License**.

<div align="center">

**Built with a swarm, not a monolith.** — Crafted by **Anmol Yadav**

</div>
