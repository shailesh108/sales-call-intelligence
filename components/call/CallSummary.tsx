import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CallAnalysis } from "@/types";

export function CallSummary({ analysis }: { analysis: CallAnalysis | null }) {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Summary</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {analysis?.call_summary ??
            "Summary will appear after analysis completes."}
        </p>
      </CardContent>
    </Card>
  );
}
