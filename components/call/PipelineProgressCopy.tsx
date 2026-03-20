"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const UPLOAD_STEPS = [
  {
    title: "Uploading your audio",
    subtitle: "Sending the file securely",
  },
  {
    title: "Transcribing",
    subtitle: "Converting speech to text",
  },
  {
    title: "Analyzing the call",
    subtitle: "Scores and coaching notes",
  },
] as const;

const PIPELINE_STATUS_COPY: Record<string, { title: string; subtitle: string }> =
  {
    PENDING: { title: "Preparing", subtitle: "Your call is in the queue" },
    TRANSCRIBING: { title: "Transcribing", subtitle: "Turning audio into text" },
    ANALYSING: { title: "Analyzing", subtitle: "Building scores and insights" },
  };

export function UploadPipelineCopy({ active }: { active: boolean }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (!active) {
      setI(0);
      return;
    }
    const id = window.setInterval(() => {
      setI((n) => (n + 1) % UPLOAD_STEPS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [active]);

  if (!active) return null;

  const step = UPLOAD_STEPS[i];

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`${i}-${step.title}`}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.25 }}
        className="text-center"
      >
        <p className="text-sm font-semibold text-foreground">{step.title}…</p>
        <p className="mt-1 text-xs text-muted-foreground">{step.subtitle}</p>
      </motion.div>
    </AnimatePresence>
  );
}

export function StatusPipelineCopy({
  status,
}: {
  status: keyof typeof PIPELINE_STATUS_COPY | string;
}) {
  const copy = PIPELINE_STATUS_COPY[status] ?? PIPELINE_STATUS_COPY.PENDING;
  return (
    <div className="text-center sm:text-left">
      <p className="text-sm font-semibold text-foreground">{copy.title}…</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{copy.subtitle}</p>
    </div>
  );
}
