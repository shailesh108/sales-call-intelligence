"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Mail, ChevronDown, ChevronRight } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TablePaginationBar } from "@/components/ui/table-pagination";
import { toast } from "sonner";
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTablePagination,
} from "@/hooks/use-table-pagination";
import { employeeActivityHref } from "@/lib/admin/employeeActivityHref";
import type { EmployeePerformanceRow } from "@/lib/dashboard/employeePerformance";
import { LOW_PERFORMANCE_SCORE_THRESHOLD } from "@/lib/dashboard/performanceConstants";

function isLowPerformance(row: EmployeePerformanceRow) {
  return (
    row.scored_calls > 0 &&
    row.avg_score != null &&
    row.avg_score < LOW_PERFORMANCE_SCORE_THRESHOLD
  );
}

export function EmployeePerformanceTable() {
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-performance"],
    queryFn: async () => {
      const res = await fetch("/api/admin/performance");
      const json = (await res.json()) as
        | EmployeePerformanceRow[]
        | { error?: string };
      if (!res.ok) {
        throw new Error("error" in json ? String(json.error) : "Failed to load");
      }
      return json as EmployeePerformanceRow[];
    },
  });

  const sendEmail = useMutation({
    mutationFn: async (employeeId: string) => {
      const res = await fetch("/api/admin/performance/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Send failed");
      }
      return json;
    },
    onSuccess: () => {
      toast.success("Email sent");
      void qc.invalidateQueries({ queryKey: ["admin-performance"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const list = useMemo(() => data ?? [], [data]);
  const { page, setPage, totalPages, range, pageSize } = useTablePagination(
    list.length,
    DEFAULT_TABLE_PAGE_SIZE
  );
  const pageRows = useMemo(
    () => list.slice(range.start, range.end),
    [list, range.start, range.end]
  );

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Employee performance
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          See call volume, scores, and open follow-ups for each rep. Reps with an
          average below {LOW_PERFORMANCE_SCORE_THRESHOLD} on scored calls are
          flagged. Use Email coach to send a coaching note by email.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="overflow-x-auto rounded-md border border-border">
          {isLoading ? (
            <div className="space-y-2 p-6">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : error ? (
            <p className="p-6 text-sm text-destructive">
              {error instanceof Error ? error.message : "Could not load"}
            </p>
          ) : list.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              No employees yet. Add accounts under Team &amp; roles.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10" />
                  <TableHead>Employee</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-right tabular-nums">Calls</TableHead>
                  <TableHead className="text-right tabular-nums">Avg. score</TableHead>
                  <TableHead className="text-right tabular-nums">
                    Open follow-ups
                  </TableHead>
                  <TableHead className="w-[200px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.map((row) => {
                  const low = isLowPerformance(row);
                  const isOpen = expanded.has(row.id);
                  return (
                    <Fragment key={row.id}>
                      <TableRow>
                        <TableCell className="align-middle">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className="h-8 w-8"
                            onClick={() => toggle(row.id)}
                            aria-expanded={isOpen}
                          >
                            {isOpen ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </Button>
                        </TableCell>
                        <TableCell className="font-medium">
                          <span className="inline-flex flex-wrap items-center gap-2">
                            <Link
                              href={employeeActivityHref(row.id)}
                              className="text-primary underline-offset-2 hover:underline"
                            >
                              {row.full_name ?? "—"}
                            </Link>
                            {low && (
                              <Badge variant="destructive" className="text-[10px]">
                                Low
                              </Badge>
                            )}
                          </span>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {row.email ?? "—"}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {row.total_calls}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {row.avg_score != null
                            ? row.avg_score.toFixed(1)
                            : "—"}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {row.open_agent_actions}
                        </TableCell>
                        <TableCell>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-1.5"
                            disabled={
                              !low ||
                              !row.email ||
                              sendEmail.isPending
                            }
                            onClick={() => sendEmail.mutate(row.id)}
                            title={
                              !low
                                ? `Available when average score is below ${LOW_PERFORMANCE_SCORE_THRESHOLD} and there is at least one scored call`
                                : "Send a coaching email to this rep"
                            }
                          >
                            <Mail className="h-3.5 w-3.5" />
                            Email coach
                          </Button>
                        </TableCell>
                      </TableRow>
                      {isOpen && (
                        <TableRow>
                          <TableCell colSpan={7} className="bg-muted/30 p-4">
                            <p className="mb-2 text-xs font-medium text-muted-foreground">
                              Open follow-ups (tap to open the call)
                            </p>
                            {row.agent_action_items.length === 0 ? (
                              <p className="text-sm text-muted-foreground">
                                No open follow-ups.
                              </p>
                            ) : (
                              <ul className="space-y-2 text-sm">
                                {row.agent_action_items.map((a) => (
                                  <li
                                    key={a.id}
                                    className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 pb-2 last:border-0"
                                  >
                                    <Link
                                      href={`/dashboard/calls/${a.call_id}`}
                                      className="text-primary underline-offset-2 hover:underline"
                                    >
                                      {a.item}
                                    </Link>
                                    <span className="shrink-0 text-xs text-muted-foreground">
                                      {a.deadline
                                        ? `Due: ${a.deadline}`
                                        : "Call "}
                                      ·{" "}
                                      {format(
                                        new Date(a.call_created_at),
                                        "MMM d, yyyy"
                                      )}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
        {!isLoading && !error && list.length > 0 && (
          <TablePaginationBar
            page={page}
            totalPages={totalPages}
            totalItems={list.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        )}
      </CardContent>
    </Card>
  );
}
