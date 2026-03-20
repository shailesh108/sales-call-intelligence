"use client";

import {
  Pie,
  PieChart,
  ResponsiveContainer,
  Cell,
  Tooltip,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Call } from "@/types";

const COLORS = {
  Positive: "hsl(142 70% 40%)",
  Neutral: "hsl(220 10% 46%)",
  Negative: "hsl(0 72% 50%)",
  Unknown: "hsl(220 14% 90%)",
};

export function SentimentChart({ calls }: { calls: Call[] }) {
  const done = calls.filter((c) => c.status === "DONE");
  const tally: Record<string, number> = {
    Positive: 0,
    Neutral: 0,
    Negative: 0,
    Unknown: 0,
  };

  for (const c of done) {
    const s = c.sentiment;
    if (s === "Positive" || s === "Neutral" || s === "Negative") {
      tally[s]++;
    } else {
      tally.Unknown++;
    }
  }

  const data = Object.entries(tally)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value }));

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Sentiment mix
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Based on completed calls
        </p>
      </CardHeader>
      <CardContent className="h-[280px]">
        {data.length === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No analyzed calls yet
          </p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={88}
                paddingAngle={2}
              >
                {data.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={
                      COLORS[entry.name as keyof typeof COLORS] ?? COLORS.Unknown
                    }
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
