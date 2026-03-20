"use client";

import { useEffect, useState } from "react";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";
import {
  ArrowRight,
  AudioLines,
  FileAudio,
  Sparkles,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";

const transcriptLines = [
  "Agent: Thanks for joining today…",
  "Customer: We're looking at a full kitchen refresh…",
  "Agent: What's your ideal timeline for install?",
];

const insightLines = [
  "Strong discovery on budget & scope",
  "Follow up: send revised quote by Friday",
];

export function LandingPipelineDemo() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => {
      setPhase((p) => (p + 1) % 3);
    }, 3200);
    return () => clearInterval(t);
  }, [reduced]);

  const active = reduced ? 2 : phase;

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto mt-10 max-w-3xl"
    >
      <p className="mb-4 text-center text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        Live pipeline preview
      </p>
      <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-b from-card/90 to-card/50 p-4 shadow-lg backdrop-blur-sm sm:p-6">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-stretch sm:gap-2">
          {/* 1 — Audio */}
          <motion.div
            className={cn(
              "rounded-xl border-2 p-4 transition-colors duration-500",
              active === 0
                ? "border-primary/50 bg-primary/5 shadow-md shadow-primary/10"
                : "border-border/60 bg-muted/20"
            )}
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              <FileAudio className="h-4 w-4 text-primary" />
              Recording
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Your uploaded call audio
            </p>
            <div className="mt-4 flex h-14 items-end justify-center gap-1">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <motion.div
                  key={i}
                  className="w-1.5 rounded-full bg-primary/70"
                  animate={
                    reduced
                      ? { height: 12 }
                      : {
                          height: [10, 28 + (i % 3) * 8, 12, 24 + (i % 2) * 10, 10],
                        }
                  }
                  transition={{
                    duration: 1.1 + i * 0.08,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: i * 0.06,
                  }}
                />
              ))}
            </div>
            <div className="mt-2 flex items-center justify-center gap-1 text-[10px] font-medium uppercase tracking-wide text-primary">
              <AudioLines className="h-3 w-3" />
              Audio in
            </div>
          </motion.div>

          <div className="hidden items-center justify-center sm:flex">
            <FlowArrow active={active >= 1} label="Transcribe" reduced={!!reduced} />
          </div>

          {/* 2 — Transcript */}
          <motion.div
            className={cn(
              "rounded-xl border-2 p-4 transition-colors duration-500",
              active === 1
                ? "border-violet-500/45 bg-violet-500/5 shadow-md shadow-violet-500/10"
                : "border-border/60 bg-muted/20"
            )}
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              <span className="font-mono text-xs text-violet-600 dark:text-violet-400">
                TXT
              </span>
              Transcript
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Speech-to-text from the recording
            </p>
            <div className="mt-3 space-y-2 font-mono text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
              <AnimatePresence mode="wait">
                {(active >= 1 || reduced) && (
                  <motion.div
                    key="tx"
                    initial={reduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-1.5"
                  >
                    {transcriptLines.map((line, i) => (
                      <motion.p
                        key={line}
                        initial={reduced ? false : { opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: reduced ? 0 : 0.15 + i * 0.12 }}
                        className="border-l-2 border-violet-500/30 pl-2"
                      >
                        {line}
                      </motion.p>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
              {active < 1 && !reduced && (
                <p className="italic text-muted-foreground/60">Waiting for audio…</p>
              )}
            </div>
          </motion.div>

          <div className="hidden items-center justify-center sm:flex">
            <FlowArrow active={active >= 2} label="AI analyze" reduced={!!reduced} />
          </div>

          {/* 3 — AI insights + score */}
          <motion.div
            className={cn(
              "rounded-xl border-2 p-4 transition-colors duration-500",
              active === 2
                ? "border-cyan-500/45 bg-cyan-500/5 shadow-md shadow-cyan-500/10"
                : "border-border/60 bg-muted/20"
            )}
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              <Sparkles className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
              AI insights
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Scores, summary & coaching signals
            </p>
            <AnimatePresence mode="wait">
              {(active >= 2 || reduced) && (
                <motion.div
                  key="ai"
                  initial={reduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-3 space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <motion.div
                      className="flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary"
                      initial={reduced ? false : { scale: 0.9 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 400, damping: 18 }}
                    >
                      <Star className="h-3.5 w-3.5 fill-primary/30" />
                      8.2 overall
                    </motion.div>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                      Positive sentiment
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-[11px] text-muted-foreground sm:text-xs">
                    {insightLines.map((line, i) => (
                      <motion.li
                        key={line}
                        initial={reduced ? false : { opacity: 0, x: 4 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: reduced ? 0 : 0.1 + i * 0.1 }}
                        className="flex gap-2"
                      >
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan-500" />
                        {line}
                      </motion.li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
            {active < 2 && !reduced && (
              <p className="mt-4 italic text-muted-foreground/60">
                Waiting for transcript…
              </p>
            )}
          </motion.div>
        </div>

        {/* Mobile flow labels */}
        <div className="mt-4 flex justify-center gap-2 sm:hidden">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-medium",
              active === 0 ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
            )}
          >
            1 · Audio
          </span>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-medium",
              active === 1 ? "bg-violet-500/15 text-violet-700 dark:text-violet-300" : "bg-muted text-muted-foreground"
            )}
          >
            2 · Transcribe
          </span>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-medium",
              active === 2 ? "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300" : "bg-muted text-muted-foreground"
            )}
          >
            3 · AI
          </span>
        </div>
      </div>
    </motion.div>
  );
}

function FlowArrow({
  active,
  label,
  reduced,
}: {
  active: boolean;
  label: string;
  reduced: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-1 px-1">
      <motion.div
        animate={
          reduced
            ? { opacity: 0.5 }
            : { opacity: active ? 1 : 0.35, scale: active ? 1.05 : 1 }
        }
        transition={{ duration: 0.35 }}
      >
        <ArrowRight
          className={cn(
            "h-6 w-6",
            active ? "text-primary" : "text-muted-foreground"
          )}
        />
      </motion.div>
      <span
        className={cn(
          "whitespace-nowrap text-[9px] font-semibold uppercase tracking-wider",
          active ? "text-primary" : "text-muted-foreground"
        )}
      >
        {label}
      </span>
    </div>
  );
}
