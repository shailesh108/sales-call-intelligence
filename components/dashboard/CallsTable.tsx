"use client";

import Link from "next/link";
import { useMemo } from "react";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TablePaginationBar } from "@/components/ui/table-pagination";
import { employeeActivityHref } from "@/lib/admin/employeeActivityHref";
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTablePagination,
} from "@/hooks/use-table-pagination";
import type { Call, CallStatus } from "@/types";

const statusVariant: Record<
  CallStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  PENDING: "outline",
  TRANSCRIBING: "secondary",
  ANALYSING: "secondary",
  DONE: "default",
  FAILED: "destructive",
};

function displayCustomerName(c: Call) {
  const n = c.customer_name?.trim();
  return n || "—";
}

export function CallsTable({
  calls,
  title = "Recent calls",
  emptyMessage,
  linkAgentToPerformance = false,
  /** Internal team: customer + rep columns. Customer portal: rep-focused list. */
  mode = "internal",
  pageSize = DEFAULT_TABLE_PAGE_SIZE,
  callsListHref,
}: {
  calls: Call[];
  title?: string;
  emptyMessage?: string;
  linkAgentToPerformance?: boolean;
  mode?: "internal" | "customer";
  /** Rows per page (default 10). */
  pageSize?: number;
  /** Optional link next to the title (e.g. full Calls page from overview). */
  callsListHref?: string;
}) {
  const sorted = useMemo(
    () =>
      [...calls].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      ),
    [calls]
  );

  const { page, setPage, totalPages, range, pageSize: ps } = useTablePagination(
    sorted.length,
    pageSize
  );

  const rows = sorted.slice(range.start, range.end);

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
        <div>
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {mode === "customer"
              ? "Open a row to review your call summary and recording."
              : linkAgentToPerformance
                ? "Customer opens the call; rep name opens their activity page."
                : "Open a call from any column."}
          </p>
        </div>
        {callsListHref && (
          <Link
            href={callsListHref}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            View all calls
          </Link>
        )}
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              {mode === "internal" ? (
                <>
                  <TableHead>Customer</TableHead>
                  <TableHead>Rep</TableHead>
                </>
              ) : (
                <TableHead>Sales rep</TableHead>
              )}
              <TableHead>Status</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Sentiment</TableHead>
              <TableHead className="text-right">When</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={mode === "internal" ? 6 : 5}
                  className="h-24 text-center text-muted-foreground"
                >
                  {emptyMessage ??
                    "No calls yet — upload an audio file to get started."}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((c) => (
                <TableRow key={c.id} className="cursor-pointer hover:bg-muted/50">
                  {mode === "internal" ? (
                    <>
                      <TableCell className="font-medium">
                        <Link
                          href={`/dashboard/calls/${c.id}`}
                          className="block w-full"
                        >
                          {displayCustomerName(c)}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {linkAgentToPerformance && c.agent_user_id ? (
                          <Link
                            href={employeeActivityHref(c.agent_user_id)}
                            className="block w-full text-primary underline-offset-2 hover:underline"
                          >
                            {c.agent_name}
                          </Link>
                        ) : (
                          <Link
                            href={`/dashboard/calls/${c.id}`}
                            className="block w-full"
                          >
                            {c.agent_name}
                          </Link>
                        )}
                      </TableCell>
                    </>
                  ) : (
                    <TableCell className="font-medium">
                      <Link
                        href={`/dashboard/calls/${c.id}`}
                        className="block w-full"
                      >
                        {c.agent_name}
                      </Link>
                    </TableCell>
                  )}
                  <TableCell>
                    <Link href={`/dashboard/calls/${c.id}`}>
                      <Badge variant={statusVariant[c.status]}>{c.status}</Badge>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Link href={`/dashboard/calls/${c.id}`}>
                      {c.overall_score != null ? c.overall_score.toFixed(1) : "—"}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    <Link href={`/dashboard/calls/${c.id}`}>
                      {c.sentiment ?? "—"}
                    </Link>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    <Link href={`/dashboard/calls/${c.id}`}>
                      {formatDistanceToNow(new Date(c.created_at), {
                        addSuffix: true,
                      })}
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <TablePaginationBar
          page={page}
          totalPages={totalPages}
          totalItems={sorted.length}
          pageSize={ps}
          onPageChange={setPage}
        />
      </CardContent>
    </Card>
  );
}
