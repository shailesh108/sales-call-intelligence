import type { CallAnalysis } from "@/types";

function listOrEmpty(raw: string[] | undefined) {
  if (!Array.isArray(raw)) return [];
  return raw.map((s) => String(s).trim()).filter(Boolean);
}

export function AIObservations({
  analysis,
}: {
  analysis: CallAnalysis | null;
}) {
  const positive = listOrEmpty(analysis?.positive_observations);
  const negative = listOrEmpty(analysis?.negative_observations);
  const hasAny = positive.length > 0 || negative.length > 0;

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-6 text-zinc-100 shadow-sm">
      <h2 className="text-base font-semibold tracking-tight text-zinc-50">
        AI-generated observations
      </h2>
      {!hasAny ? (
        <p className="mt-4 text-sm leading-relaxed text-zinc-400">
          Positive and improvement notes will appear here after analysis. Older
          calls may only have coaching notes in the sidebar.
        </p>
      ) : (
        <div className="mt-5 space-y-6">
          {positive.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-emerald-400/90">
                Positive observations
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-zinc-200">
                {positive.map((line, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500/80" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {negative.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-rose-400/90">
                Negative observations
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-zinc-200">
                {negative.map((line, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500/80" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
