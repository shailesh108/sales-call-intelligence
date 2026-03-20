import { ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ActionItem } from "@/types";

export function ActionItems({ items }: { items: ActionItem[] }) {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="space-y-2 pb-2">
        <CardTitle className="text-base font-semibold">
          Follow-up action items
        </CardTitle>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The system detects commitments and next steps from the call and lists
          them here so nothing slips through the cracks.
        </p>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">None captured yet.</p>
        ) : (
          <ul className="space-y-3">
            {items.map((a) => (
              <li key={a.id} className="flex gap-3 text-sm leading-snug">
                <ArrowRight
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <span className="block font-medium text-foreground">
                    {a.item}
                  </span>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary" className="text-[10px]">
                      {a.owner}
                    </Badge>
                    {a.deadline && <span>Due: {a.deadline}</span>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
