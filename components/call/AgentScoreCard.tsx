import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { CallAnalysis } from "@/types";

const labels: Record<keyof CallAnalysis["agent_scores"], string> = {
  communication_clarity: "Communication clarity",
  politeness: "Politeness",
  business_knowledge: "Business knowledge",
  problem_handling: "Problem handling",
  listening_ability: "Listening",
};

export function AgentScoreCard({ analysis }: { analysis: CallAnalysis | null }) {
  const scores = analysis?.agent_scores;

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Agent scores</CardTitle>
        {analysis?.overall_score != null && (
          <p className="text-sm text-muted-foreground">
            Overall:{" "}
            <span className="font-semibold text-foreground">
              {analysis.overall_score.toFixed(1)}
            </span>{" "}
            / 10
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {!scores ? (
          <p className="text-sm text-muted-foreground">No scores yet</p>
        ) : (
          (Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
            <div key={key} className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span>{labels[key]}</span>
                <span className="text-muted-foreground">
                  {scores[key]?.toFixed(1) ?? "—"}
                </span>
              </div>
              <Progress value={(scores[key] ?? 0) * 10} className="h-2" />
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
