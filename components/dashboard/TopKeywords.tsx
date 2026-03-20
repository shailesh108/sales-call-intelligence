"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Call } from "@/types";

export function TopKeywords({ calls }: { calls: Call[] }) {
  const freq = new Map<string, number>();
  for (const c of calls) {
    if (c.status !== "DONE" || !c.keywords?.length) continue;
    for (const k of c.keywords) {
      const key = k.trim().toLowerCase();
      if (!key) continue;
      freq.set(key, (freq.get(key) ?? 0) + 1);
    }
  }

  const top = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Top keywords</CardTitle>
        <p className="text-sm text-muted-foreground">
          Common themes from completed calls
        </p>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {top.length === 0 ? (
          <p className="text-sm text-muted-foreground">No keywords yet</p>
        ) : (
          top.map(([word, count]) => (
            <Badge key={word} variant="secondary" className="gap-1.5 px-2 py-1">
              <span className="font-medium capitalize">{word}</span>
              <span className="text-muted-foreground">×{count}</span>
            </Badge>
          ))
        )}
      </CardContent>
    </Card>
  );
}
