import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function TranscriptPanel({ text }: { text: string | null }) {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Transcript</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="max-h-[420px] overflow-y-auto rounded-md border bg-muted/20 p-4 text-sm leading-relaxed">
          {text ? (
            <p className="whitespace-pre-wrap">{text}</p>
          ) : (
            <p className="text-muted-foreground">Transcript pending…</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
