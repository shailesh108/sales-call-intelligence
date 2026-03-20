"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const BAR_COUNT = 5;

export function WaveformAnimation({
  className,
  barClassName,
}: {
  className?: string;
  /** e.g. bg-foreground/70 for light-on-dark */
  barClassName?: string;
}) {
  return (
    <div
      className={cn(
        "flex h-10 items-end justify-center gap-[3px]",
        className
      )}
      aria-hidden
    >
      {Array.from({ length: BAR_COUNT }, (_, i) => (
        <motion.span
          key={i}
          className={cn(
            "block w-1.5 origin-bottom rounded-full bg-foreground/75",
            barClassName
          )}
          style={{ height: 32 }}
          animate={{
            scaleY: [0.35, 1, 0.45, 0.85, 0.35],
          }}
          transition={{
            duration: 1.25,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.14,
          }}
        />
      ))}
    </div>
  );
}
