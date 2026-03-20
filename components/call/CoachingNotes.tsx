import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CallAnalysis } from "@/types";

export function CoachingNotes({ analysis }: { analysis: CallAnalysis | null }) {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Coaching notes</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {analysis?.coaching_notes ??
            "Coaching guidance will appear after analysis completes."}
        </p>
      </CardContent>
    </Card>
  );
}
