import { endOfDay, startOfDay } from "date-fns";
import type { Call } from "@/types";

export type SentimentFilter = "all" | "Positive" | "Neutral" | "Negative" | "Unknown";

export type CallsFilterState = {
  employeeId: string;
  sentiment: SentimentFilter;
  /** Inclusive [min, max] on 0–10; full [0, 10] means no score filter. */
  scoreRange: [number, number];
  dateFrom: string;
  dateTo: string;
};

export const defaultCallsFilterState = (): CallsFilterState => ({
  employeeId: "",
  sentiment: "all",
  scoreRange: [0, 10],
  dateFrom: "",
  dateTo: "",
});

export function isScoreRangeFiltered(range: [number, number]): boolean {
  const [a, b] = range;
  return a > 0 || b < 10;
}

export function hasActiveCallsFilters(f: CallsFilterState): boolean {
  return (
    f.employeeId !== "" ||
    f.sentiment !== "all" ||
    isScoreRangeFiltered(f.scoreRange) ||
    f.dateFrom !== "" ||
    f.dateTo !== ""
  );
}

export function filterCalls(calls: Call[], f: CallsFilterState): Call[] {
  const [rMin, rMax] = f.scoreRange;
  const scoreFilterActive = isScoreRangeFiltered(f.scoreRange);

  let fromTs: number | null = null;
  let toTs: number | null = null;
  if (f.dateFrom) {
    fromTs = startOfDay(new Date(`${f.dateFrom}T12:00:00`)).getTime();
  }
  if (f.dateTo) {
    toTs = endOfDay(new Date(`${f.dateTo}T12:00:00`)).getTime();
  }

  return calls.filter((c) => {
    if (f.employeeId && c.agent_user_id !== f.employeeId) return false;

    if (f.sentiment !== "all") {
      if (f.sentiment === "Unknown") {
        if (
          c.sentiment === "Positive" ||
          c.sentiment === "Neutral" ||
          c.sentiment === "Negative"
        ) {
          return false;
        }
      } else if (c.sentiment !== f.sentiment) {
        return false;
      }
    }

    if (scoreFilterActive) {
      if (c.overall_score == null) return false;
      if (c.overall_score < rMin || c.overall_score > rMax) return false;
    }

    const t = new Date(c.created_at).getTime();
    if (fromTs != null && t < fromTs) return false;
    if (toTs != null && t > toTs) return false;

    return true;
  });
}
