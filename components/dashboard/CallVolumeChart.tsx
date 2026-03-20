"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  buildVolumeChartSeries,
  type VolumePeriod,
} from "@/lib/dashboard/adminAnalytics";

const PERIOD_LABEL: Record<VolumePeriod, string> = {
  "1h": "hour",
  "8h": "8 hours",
  "1d": "day",
  "7d": "7 days",
  "30d": "30 days",
};

const PERIOD_OPTIONS: { value: VolumePeriod; label: string }[] = [
  { value: "1h", label: "1 hour" },
  { value: "8h", label: "8 hours" },
  { value: "1d", label: "1 day" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
];

export function CallVolumeChart({
  calls,
  scope = "team",
}: {
  calls: { created_at: string }[];
  /** `team` = all calls you can see (admin). `mine` = your assigned calls (employee). `employee` = admin viewing one rep. */
  scope?: "team" | "mine" | "employee";
}) {
  const [period, setPeriod] = useState<VolumePeriod>("1h");

  const chartData = useMemo(
    () => buildVolumeChartSeries(calls, period),
    [calls, period]
  );

  const total = useMemo(
    () => chartData.reduce((a, p) => a + p.count, 0),
    [chartData]
  );

  const tiltXAxis =
    period === "30d" ||
    period === "1d" ||
    period === "8h" ||
    period === "1h";
  const xAxisAngle = tiltXAxis ? -40 : 0;
  const bottomMargin = tiltXAxis ? 52 : 8;
  const tickInterval =
    period === "1h"
      ? 1
      : period === "1d"
        ? 2
        : period === "30d"
          ? 3
          : undefined;

  const windowPhrase =
    period === "1h"
      ? "the last hour"
      : period === "8h"
        ? "the last 8 hours"
        : `the last ${PERIOD_LABEL[period]}`;

  const subtitle =
    scope === "mine"
      ? `${total} call${total !== 1 ? "s" : ""} in ${windowPhrase} — your assigned calls (all statuses)`
      : scope === "employee"
        ? `${total} call${total !== 1 ? "s" : ""} in ${windowPhrase} — this rep's assigned calls (all statuses)`
        : `${total} call${total !== 1 ? "s" : ""} in ${windowPhrase} (all statuses)`;

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold">
            Call volume by period
          </CardTitle>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            Range
          </span>
          <Select
            value={period}
            onValueChange={(v) => {
              if (
                v === "1h" ||
                v === "8h" ||
                v === "1d" ||
                v === "7d" ||
                v === "30d"
              ) {
                setPeriod(v);
              }
            }}
          >
            <SelectTrigger className="w-[148px] sm:w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIOD_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="h-[280px]">
        {total === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No calls in this window yet
          </p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 8, bottom: bottomMargin, left: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11 }}
                angle={xAxisAngle}
                textAnchor={xAxisAngle ? "end" : "middle"}
                height={xAxisAngle ? 56 : 28}
                interval={tickInterval}
                className="text-muted-foreground"
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} width={36} />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid hsl(var(--border))",
                }}
                formatter={(value) => [
                  typeof value === "number" ? value : "—",
                  "Calls",
                ]}
              />
              <Bar
                dataKey="count"
                name="Calls"
                fill="hsl(var(--primary))"
                radius={[6, 6, 0, 0]}
                maxBarSize={
                  period === "1h" ? 20 : period === "1d" ? 28 : 48
                }
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
