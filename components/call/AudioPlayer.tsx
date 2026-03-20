"use client";

import { useEffect, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Play, Pause, Loader2 } from "lucide-react";

export function AudioPlayer({ callId }: { callId: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WaveSurfer | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const el = containerRef.current;
    if (!el) return;

    (async () => {
      try {
        const res = await fetch(`/api/calls/${callId}/audio`);
        const json = (await res.json()) as {
          signedUrl?: string;
          error?: string;
        };
        if (!res.ok) {
          setError(json.error ?? "Could not load audio");
          return;
        }
        if (!json.signedUrl || cancelled) return;

        const ws = WaveSurfer.create({
          container: el,
          height: 88,
          waveColor: "hsl(220 14% 84%)",
          progressColor: "hsl(220 70% 50%)",
          cursorColor: "hsl(220 70% 40%)",
          barWidth: 2,
          barGap: 1,
          url: json.signedUrl,
        });

        ws.on("ready", () => {
          if (!cancelled) setReady(true);
        });
        ws.on("play", () => setPlaying(true));
        ws.on("pause", () => setPlaying(false));
        ws.on("finish", () => setPlaying(false));

        wsRef.current = ws;
      } catch {
        if (!cancelled) setError("Failed to initialize player");
      }
    })();

    return () => {
      cancelled = true;
      wsRef.current?.destroy();
      wsRef.current = null;
    };
  }, [callId]);

  function toggle() {
    const ws = wsRef.current;
    if (!ws) return;
    ws.playPause();
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-semibold">Recording</CardTitle>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="gap-1.5"
          disabled={!ready || !!error}
          onClick={() => toggle()}
        >
          {ready ? (
            playing ? (
              <>
                <Pause className="h-4 w-4" /> Pause
              </>
            ) : (
              <>
                <Play className="h-4 w-4" /> Play
              </>
            )
          ) : error ? null : (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </>
          )}
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : (
          <div ref={containerRef} className="w-full rounded-md bg-muted/40 p-2" />
        )}
      </CardContent>
    </Card>
  );
}
