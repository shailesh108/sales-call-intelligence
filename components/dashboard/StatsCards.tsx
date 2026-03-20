"use client";

import { motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Phone,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Call } from "@/types";

function avgScore(calls: Call[]) {
  const done = calls.filter(
    (c) => c.status === "DONE" && c.overall_score != null
  );
  if (!done.length) return null;
  const sum = done.reduce((a, c) => a + (c.overall_score ?? 0), 0);
  return (sum / done.length).toFixed(1);
}

export function StatsCards({
  calls,
  ongoingCount,
}: {
  calls: Call[];
  /** Admin-only: calls in PENDING / TRANSCRIBING / ANALYSING */
  ongoingCount?: number;
}) {
  const total = calls.length;
  const done = calls.filter((c) => c.status === "DONE").length;
  const failed = calls.filter((c) => c.status === "FAILED").length;
  const score = avgScore(calls);

  const items = [
    {
      title: "Total calls",
      value: total,
      icon: Phone,
      hint: "Calls you can see here",
    },
    ...(ongoingCount !== undefined
      ? [
          {
            title: "Ongoing pipeline",
            value: ongoingCount,
            icon: Activity,
            hint: "Still processing",
          },
        ]
      : []),
    {
      title: "Analyzed",
      value: done,
      icon: CheckCircle2,
      hint: "Finished analyzing",
    },
    {
      title: "Avg. score",
      value: score ?? "—",
      icon: TrendingUp,
      hint: "From completed calls",
    },
    {
      title: "Needs attention",
      value: failed,
      icon: BarChart3,
      hint: "Something went wrong",
    },
  ];

  const gridClass =
    ongoingCount !== undefined
      ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
      : "grid gap-4 sm:grid-cols-2 xl:grid-cols-4";

  return (
    <div className={gridClass}>
      {items.map((item, i) => (
        <motion.div
          key={item.title}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
        >
          <Card className="overflow-hidden border-0 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {item.title}
              </CardTitle>
              <item.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tracking-tight">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{item.hint}</p>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
