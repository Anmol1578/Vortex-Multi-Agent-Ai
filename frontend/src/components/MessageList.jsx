import React, { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import MessageBubble from "./MessageBubble";

function VortexBadge() {
  return (
    <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-[#14151A] to-[#0B2E22] flex items-center justify-center relative overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
      <div className="absolute inset-0 bg-[#1E7A56]/25 blur-md rounded-full scale-75" />
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        className="relative z-10"
      >
        <defs>
          <linearGradient id="vGradientEmpty" x1="0" y1="0" x2="24" y2="24">
            <stop offset="0%" stopColor="#5EEAD4" />
            <stop offset="100%" stopColor="#1E7A56" />
          </linearGradient>
        </defs>
        <path
          d="M3 4L12 20L21 4"
          stroke="url(#vGradientEmpty)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M7.5 4L12 12.5L16.5 4"
          stroke="url(#vGradientEmpty)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity="0.5"
        />
      </svg>
      <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#1E7A56] motion-safe:animate-[blink_2.2s_ease-in-out_infinite] ring-2 ring-white z-10" />
    </div>
  );
}

const SUGGESTIONS = [
  "Summarize a PDF or document",
  "Write & preview a React component",
  "Research the latest tech news",
];

function EmptyState({ onSuggest }) {
  return (
    <div className="h-full flex flex-col items-center justify-center px-6 text-center relative overflow-hidden">
      <span
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 flex items-center justify-center font-[Space_Grotesk,sans-serif] font-bold text-[16vw] text-black/[0.02] tracking-tight"
      >
        VORTEX
      </span>

      <span className="inline-flex items-center gap-2 text-[11px] font-[IBM_Plex_Mono,monospace] tracking-wide uppercase text-[#3B8B68] bg-[#3B8B68]/[0.08] border border-[#3B8B68]/20 rounded-md px-3 py-1.5 mb-6 motion-safe:animate-[fadeUp_0.5s_ease-out_both]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#3B8B68] motion-safe:animate-[blink_2.2s_ease-in-out_infinite]" />
        Ready when you are
      </span>

      <div className="motion-safe:animate-[fadeUp_0.5s_ease-out_0.05s_both]">
        <VortexBadge />
      </div>

      <h1 className="text-[26px] font-medium tracking-[-0.02em] text-zinc-900 mt-6 motion-safe:animate-[fadeUp_0.5s_ease-out_0.1s_both]">
        How can I help you today?
      </h1>
      <p className="text-zinc-500 text-sm font-normal mt-2 max-w-md motion-safe:animate-[fadeUp_0.5s_ease-out_0.15s_both]">
        Ask anything or attach a PDF or image — Vortex routes it to the right
        assistant for chat, search, code, docs, or visuals.
      </p>

      <div className="flex flex-wrap gap-2.5 justify-center mt-8 max-w-xl motion-safe:animate-[fadeUp_0.5s_ease-out_0.2s_both]">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onSuggest(s)}
            className="text-[13.5px] font-normal text-zinc-600 rounded-lg border border-zinc-200/80 bg-[#FAFAFA] px-4 py-2 transition-all duration-200 hover:border-zinc-300 hover:bg-white hover:text-zinc-900 hover:-translate-y-0.5 shadow-2xs"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="absolute bottom-6 inline-flex items-center gap-2 text-xs font-normal text-zinc-400 motion-safe:animate-[fadeUp_0.5s_ease-out_0.25s_both]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#3B8B68] motion-safe:animate-[blink_1.8s_ease-in-out_infinite]" />
        All assistants ready · Vortex-Ai
      </div>
    </div>
  );
}

/* --------------------------- typing indicator --------------------------- */
const DEFAULT_THINKING_LABELS = [
  "Reading context",
  "Planning approach",
  "Reasoning through steps",
  "Drafting response",
  "Double-checking output",
];

const LABEL_INTERVAL_MS = 2200;

function useThinkingStep(active, labels) {
  const [index, setIndex] = useState(0);
  const labelsKey = labels.join("|");

  useEffect(() => {
    setIndex(0);
  }, [labelsKey]);

  useEffect(() => {
    if (!active || labels.length <= 1) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1 < labels.length ? i + 1 : i));
    }, LABEL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [active, labelsKey, labels.length]);

  return { index, label: labels[index] ?? labels[0] };
}

function ThinkingDots({ reducedMotion }) {
  if (reducedMotion) {
    return (
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        <span className="w-1.5 h-1.5 rounded-full bg-[#3B8B68]" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#3B8B68]/60" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#3B8B68]/35" />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-[#3B8B68]"
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
          transition={{
            duration: 1.1,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.18,
          }}
        />
      ))}
    </span>
  );
}

function StepSpinner({ reducedMotion }) {
  if (reducedMotion) {
    return (
      <span className="inline-block h-2 w-2 rounded-full bg-[#3B8B68]" />
    );
  }
  return (
    <motion.span
      className="inline-block h-3.5 w-3.5 rounded-full border-[1.5px] border-zinc-300 border-t-[#3B8B68]"
      animate={{ rotate: 360 }}
      transition={{ duration: 0.75, repeat: Infinity, ease: "linear" }}
      aria-hidden="true"
    />
  );
}

function TypingIndicator({ agent, liveSteps = [] }) {
  const reducedMotion = useReducedMotion();
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 100);
    return () => clearInterval(timer);
  }, []);

  const steps =
    liveSteps.length > 0
      ? liveSteps
      : [{ id: "init", label: "Sending request", status: "running" }];

  const doneCount = steps.filter((s) => s.status === "done").length;
  const progressPct = Math.min(
    94,
    Math.max(12, Math.round(((doneCount + 0.45) / Math.max(steps.length, 3)) * 100)),
  );

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 10, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.985 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="flex justify-start"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl rounded-tl-sm border border-zinc-200/80 bg-[#FAFAFA] shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
        {/* Top subtle progress bar */}
        <div className="h-[2px] w-full bg-zinc-200/60 overflow-hidden">
          <motion.div
            className="h-full bg-[#3B8B68]"
            initial={{ width: "8%" }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>

        <div className="px-4 py-3.5 space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ThinkingDots reducedMotion={reducedMotion} />
              <span className="text-[13px] font-medium text-zinc-800">
                {agent?.label ? `Vortex · ${agent.label}` : "Vortex"}
              </span>
            </div>
            <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
              {(elapsedMs / 1000).toFixed(1)}s
            </span>
          </div>

          {/* Step list */}
          <div className="border-l-2 border-zinc-200/90 pl-3 space-y-2 text-[13px]">
            <AnimatePresence initial={false}>
              {steps.map((step) => {
                const isDone = step.status === "done";
                return (
                  <motion.div
                    key={step.id}
                    layout="position"
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className={`flex items-center gap-2.5 ${
                      isDone ? "text-zinc-400" : "text-zinc-800 font-medium"
                    }`}
                  >
                    {isDone ? (
                      <motion.span
                        initial={reducedMotion ? false : { scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 450, damping: 22 }}
                        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#3B8B68]/15 text-[10px] font-semibold text-[#3B8B68]"
                      >
                        ✓
                      </motion.span>
                    ) : (
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">
                        <StepSpinner reducedMotion={reducedMotion} />
                      </span>
                    )}

                    <span className="truncate">
                      {step.label}
                      {!isDone ? "…" : ""}
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* --------------------------- main list --------------------------- */

function MessageList({
  messages,
  thinking,
  activeAgent,
  liveSteps,
  onSuggest,
  onOpenArtifact,
  scrollRef,
}) {
  return (
    <div ref={scrollRef} className="flex-1 overflow-y-auto w-full">
      {messages.length === 0 ? (
        <EmptyState onSuggest={onSuggest} />
      ) : (
        <div className="w-full flex justify-center">
          <div className="w-full max-w-[820px] px-6 py-10 space-y-6 box-border">
            {messages.map((m, i) => (
              <MessageBubble
                key={i}
                message={m}
                onOpenArtifact={onOpenArtifact}
              />
            ))}
            <AnimatePresence>
              {thinking && activeAgent && (
                <TypingIndicator
                  key="typing-indicator"
                  agent={activeAgent}
                  liveSteps={liveSteps}
                />
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}

export default MessageList;
