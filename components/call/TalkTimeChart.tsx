"use client";

import {
  Bar,
  BarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CallAnalysis } from "@/types";

export function TalkTimeChart({ analysis }: { analysis: CallAnalysis | null }) {
  const agent = analysis?.talk_time?.agent_pct ?? 0;
  const customer = analysis?.talk_time?.customer_pct ?? 0;
  const data = [
    { name: "Agent", pct: agent },
    { name: "Customer", pct: customer },
  ];

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Talk time</CardTitle>
        {analysis?.talk_time?.assessment && (
          <p className="text-sm text-muted-foreground">
            {analysis.talk_time.assessment}
          </p>
        )}
      </CardHeader>
      <CardContent className="h-[220px]">
        {!analysis ? (
          <p className="text-sm text-muted-foreground">No data yet</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis type="number" domain={[0, 100]} unit="%" />
              <YAxis type="category" dataKey="name" width={72} />
              <Tooltip
                formatter={(v) => [
                  `${Number(v ?? 0).toFixed(0)}%`,
                  "Share",
                ]}
              />
              <Bar dataKey="pct" fill="hsl(220 70% 50%)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
