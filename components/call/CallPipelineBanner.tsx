"use client";

import { useEffect, useState } from "react";
import { useRouter } from "nextjs-toploader/app";
import { motion } from "framer-motion";
import { WaveformAnimation } from "@/components/call/WaveformAnimation";
import { StatusPipelineCopy } from "@/components/call/PipelineProgressCopy";
import type { CallStatus } from "@/types";

const PIPELINE: CallStatus[] = ["PENDING", "TRANSCRIBING", "ANALYSING"];

export function CallPipelineBanner({
  callId,
  initialStatus,
}: {
  callId: string;
  initialStatus: CallStatus;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<CallStatus>(initialStatus);

  useEffect(() => {
    setStatus(initialStatus);
  }, [initialStatus]);

  useEffect(() => {
    if (!PIPELINE.includes(status)) return;

    const poll = async () => {
      try {
        const res = await fetch(`/api/calls/${callId}`);
        if (!res.ok) return;
        const data = (await res.json()) as { status?: CallStatus };
        const next = data.status;
        if (!next) return;
        setStatus(next);
        if (!PIPELINE.includes(next)) {
          router.refresh();
        }
      } catch {
        /* ignore */
      }
    };

    const id = window.setInterval(() => {
      void poll();
    }, 2500);
    void poll();

    return () => window.clearInterval(id);
  }, [callId, status, router]);

  if (!PIPELINE.includes(status)) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="flex flex-col gap-4 rounded-xl border border-border bg-gradient-to-br from-muted/60 to-muted/30 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
        <WaveformAnimation />
        <StatusPipelineCopy status={status} />
      </div>
      <p className="text-center text-[11px] text-muted-foreground sm:max-w-[12rem] sm:text-right">
        This page updates automatically when processing finishes.
      </p>
    </motion.div>
  );
}
