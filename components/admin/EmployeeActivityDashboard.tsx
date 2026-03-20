"use client";

import Link from "next/link";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { CallVolumeChart } from "@/components/dashboard/CallVolumeChart";
import { SentimentChart } from "@/components/dashboard/SentimentChart";
import { TopKeywords } from "@/components/dashboard/TopKeywords";
import { CallsTable } from "@/components/dashboard/CallsTable";
import { DEFAULT_TABLE_PAGE_SIZE } from "@/hooks/use-table-pagination";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { countOngoingCalls } from "@/lib/dashboard/adminAnalytics";
import type { Call } from "@/types";

type OpenTask = {
  id: string;
  item: string;
  deadline: string | null;
  call_id: string;
};

export function EmployeeActivityDashboard({
  calls,
  openAgentTasks,
}: {
  calls: Call[];
  openAgentTasks: OpenTask[];
}) {
  const ongoingCount = countOngoingCalls(calls);

  return (
    <div className="space-y-8">
      <StatsCards calls={calls} ongoingCount={ongoingCount} />

      <CallVolumeChart
        calls={calls.map((c) => ({ created_at: c.created_at }))}
        scope="employee"
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <SentimentChart calls={calls} />
        <TopKeywords calls={calls} />
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Open follow-ups
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Follow-up items for this rep that are still open.
          </p>
        </CardHeader>
        <CardContent>
          {openAgentTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No open follow-ups.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {openAgentTasks.map((t) => (
                <li
                  key={t.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/80 pb-3 last:border-0 last:pb-0"
                >
                  <Link
                    href={`/dashboard/calls/${t.call_id}`}
                    className="font-medium text-primary underline-offset-2 hover:underline"
                  >
                    {t.item}
                  </Link>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {t.deadline ? `Due: ${t.deadline}` : "No deadline"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <CallsTable
        calls={calls}
        title="All assigned calls"
        pageSize={DEFAULT_TABLE_PAGE_SIZE}
      />
    </div>
  );
}
