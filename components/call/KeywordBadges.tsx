import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Call } from "@/types";

export function KeywordBadges({ call }: { call: Call }) {
  const words = call.keywords ?? [];

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Keywords</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {words.length === 0 ? (
          <p className="text-sm text-muted-foreground">None extracted</p>
        ) : (
          words.map((w) => (
            <Badge key={w} variant="outline">
              {w}
            </Badge>
          ))
        )}
      </CardContent>
    </Card>
  );
}
