import { Check, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CallAnalysis } from "@/types";

export function DiscoveryCoverage({
  analysis,
}: {
  analysis: CallAnalysis | null;
}) {
  const topics = analysis?.discovery_coverage ?? [];

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Discovery coverage
        </CardTitle>
      </CardHeader>
      <CardContent>
        {topics.length === 0 ? (
          <p className="text-sm text-muted-foreground">No checklist yet</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {topics.map((t) => (
              <li
                key={t.topic}
                className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
              >
                {t.asked ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <X className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <span>{t.topic}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
