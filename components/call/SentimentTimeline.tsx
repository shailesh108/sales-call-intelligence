import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CallAnalysis } from "@/types";

export function SentimentTimeline({
  analysis,
}: {
  analysis: CallAnalysis | null;
}) {
  const shifts = analysis?.sentiment?.shifts ?? [];

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Sentiment timeline
        </CardTitle>
        {analysis?.sentiment?.overall && (
          <Badge variant="secondary">{analysis.sentiment.overall}</Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {shifts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No shifts detected for this call.
          </p>
        ) : (
          <ul className="space-y-3">
            {shifts.map((s, i) => (
              <li
                key={`${s.timestamp}-${i}`}
                className="rounded-lg border bg-muted/30 p-3 text-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {s.timestamp}
                  </span>
                  <Badge variant="outline">{s.emotion}</Badge>
                </div>
                <p className="mt-1 text-muted-foreground">{s.trigger}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
