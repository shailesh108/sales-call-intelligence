import { format } from "date-fns";
import type { Call } from "@/types";

const ONGOING: Call["status"][] = ["PENDING", "TRANSCRIBING", "ANALYSING"];

export function countOngoingCalls(calls: Call[]): number {
  return calls.filter((c) => ONGOING.includes(c.status)).length;
}

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const FIVE_MIN_MS = 5 * 60 * 1000;

/** Rolling window for the admin call volume chart */
export type VolumePeriod = "1h" | "8h" | "1d" | "7d" | "30d";

export type VolumeChartPoint = { label: string; count: number };

/**
 * Buckets calls for the rolling window ending now:
 * 1h → 12×5 min, 8h → 8×1 h, 1d → 24×1 h, 7d / 30d → daily.
 */
export function buildVolumeChartSeries(
  calls: { created_at: string }[],
  period: VolumePeriod
): VolumeChartPoint[] {
  const now = Date.now();

  if (period === "1h") {
    const start = now - HOUR_MS;
    const bucketCount = 12;
    const bucketMs = FIVE_MIN_MS;
    const counts = Array.from({ length: bucketCount }, () => 0);
    for (const c of calls) {
      const t = new Date(c.created_at).getTime();
      if (t < start || t > now) continue;
      const idx = Math.min(
        bucketCount - 1,
        Math.max(0, Math.floor((t - start) / bucketMs))
      );
      counts[idx]++;
    }
    return counts.map((count, i) => ({
      label: format(new Date(start + i * bucketMs + bucketMs / 2), "h:mm a"),
      count,
    }));
  }

  if (period === "8h") {
    const start = now - 8 * HOUR_MS;
    const bucketCount = 8;
    const counts = Array.from({ length: bucketCount }, () => 0);
    for (const c of calls) {
      const t = new Date(c.created_at).getTime();
      if (t < start || t > now) continue;
      const idx = Math.min(
        bucketCount - 1,
        Math.max(0, Math.floor((t - start) / HOUR_MS))
      );
      counts[idx]++;
    }
    return counts.map((count, i) => ({
      label: format(new Date(start + i * HOUR_MS + HOUR_MS / 2), "h a"),
      count,
    }));
  }

  if (period === "1d") {
    const start = now - 24 * HOUR_MS;
    const counts = Array.from({ length: 24 }, () => 0);
    for (const c of calls) {
      const t = new Date(c.created_at).getTime();
      if (t < start || t > now) continue;
      const idx = Math.min(23, Math.max(0, Math.floor((t - start) / HOUR_MS)));
      counts[idx]++;
    }
    return counts.map((count, i) => ({
      label: format(new Date(start + i * HOUR_MS + HOUR_MS / 2), "h a"),
      count,
    }));
  }

  if (period === "7d") {
    const start = now - 7 * DAY_MS;
    const counts = Array.from({ length: 7 }, () => 0);
    for (const c of calls) {
      const t = new Date(c.created_at).getTime();
      if (t < start || t > now) continue;
      const idx = Math.min(6, Math.max(0, Math.floor((t - start) / DAY_MS)));
      counts[idx]++;
    }
    return counts.map((count, i) => ({
      label: format(new Date(start + i * DAY_MS + DAY_MS / 2), "EEE M/d"),
      count,
    }));
  }

  const start = now - 30 * DAY_MS;
  const counts = Array.from({ length: 30 }, () => 0);
  for (const c of calls) {
    const t = new Date(c.created_at).getTime();
    if (t < start || t > now) continue;
    const idx = Math.min(29, Math.max(0, Math.floor((t - start) / DAY_MS)));
    counts[idx]++;
  }
  return counts.map((count, i) => ({
    label: format(new Date(start + i * DAY_MS + DAY_MS / 2), "M/d"),
    count,
  }));
}

export type TopRatedRow = {
  agent_user_id: string;
  full_name: string | null;
  avg_score: number;
  analyzed_calls: number;
};

export function topRatedEmployees(
  calls: Call[],
  nameByAgentId: Map<string, string | null>
): TopRatedRow[] {
  const byAgent = new Map<string, number[]>();

  for (const c of calls) {
    if (
      c.status !== "DONE" ||
      c.overall_score == null ||
      !c.agent_user_id
    ) {
      continue;
    }
    const list = byAgent.get(c.agent_user_id) ?? [];
    list.push(c.overall_score);
    byAgent.set(c.agent_user_id, list);
  }

  const rows: TopRatedRow[] = Array.from(byAgent.entries()).map(
    ([agent_user_id, scores]) => {
      const sum = scores.reduce((a, s) => a + s, 0);
      return {
        agent_user_id,
        full_name: nameByAgentId.get(agent_user_id) ?? null,
        avg_score: sum / scores.length,
        analyzed_calls: scores.length,
      };
    }
  );

  return rows.sort((a, b) => b.avg_score - a.avg_score);
}
