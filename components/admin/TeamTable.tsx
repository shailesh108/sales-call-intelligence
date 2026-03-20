"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { employeeActivityHref } from "@/lib/admin/employeeActivityHref";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { RangeSlider } from "@/components/ui/range-slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { TablePaginationBar } from "@/components/ui/table-pagination";
import {
  DEFAULT_TABLE_PAGE_SIZE,
  useTablePagination,
} from "@/hooks/use-table-pagination";
import type { UserRole } from "@/types";

type Row = {
  id: string;
  full_name: string | null;
  role: UserRole;
  email: string | null;
  created_at: string;
  total_calls: number;
  avg_score: number | null;
};

function filterTeamRows(
  rows: Row[],
  scoreRange: [number, number],
  callsRange: [number, number],
  callsMaxBound: number
): Row[] {
  const scoreActive = scoreRange[0] > 0 || scoreRange[1] < 10;
  const callsActive =
    callsRange[0] > 0 || callsRange[1] < callsMaxBound;

  return rows.filter((row) => {
    if (callsActive) {
      if (row.total_calls < callsRange[0] || row.total_calls > callsRange[1]) {
        return false;
      }
    }
    if (scoreActive) {
      if (row.avg_score == null) return false;
      if (
        row.avg_score < scoreRange[0] ||
        row.avg_score > scoreRange[1]
      ) {
        return false;
      }
    }
    return true;
  });
}

export function TeamTable() {
  const qc = useQueryClient();
  const [scoreRange, setScoreRange] = useState<[number, number]>([0, 10]);
  const [callsRange, setCallsRange] = useState<[number, number]>([0, 10]);
  const callsRangeInitialized = useRef(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const res = await fetch("/api/admin/users");
      const json = (await res.json()) as Row[] | { error?: string };
      if (!res.ok) {
        throw new Error("error" in json ? json.error : "Failed to load");
      }
      return json as Row[];
    },
  });

  const maxCallsBound = useMemo(() => {
    const list = data ?? [];
    if (list.length === 0) return 10;
    return Math.max(10, ...list.map((r) => r.total_calls));
  }, [data]);

  useEffect(() => {
    if (!data?.length || callsRangeInitialized.current) return;
    callsRangeInitialized.current = true;
    const m = Math.max(10, ...data.map((r) => r.total_calls));
    setCallsRange([0, m]);
  }, [data]);

  const filtered = useMemo(
    () =>
      filterTeamRows(data ?? [], scoreRange, callsRange, maxCallsBound),
    [data, scoreRange, callsRange, maxCallsBound]
  );

  const { page, setPage, totalPages, range, pageSize } = useTablePagination(
    filtered.length,
    DEFAULT_TABLE_PAGE_SIZE
  );

  const pageRows = useMemo(
    () => filtered.slice(range.start, range.end),
    [filtered, range.start, range.end]
  );

  const scoreFilterActive = scoreRange[0] > 0 || scoreRange[1] < 10;
  const callsFilterActive =
    callsRange[0] > 0 || callsRange[1] < maxCallsBound;
  const filtersActive = scoreFilterActive || callsFilterActive;

  const mutation = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: UserRole }) => {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "Update failed");
      }
      return json;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("Role updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Directory</CardTitle>
        <p className="text-sm text-muted-foreground">
          Scores reflect completed calls with a rating. Totals count every call
          assigned to that person. Tap an employee name to see their activity.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border border-border bg-muted/30 p-4">
          <p className="mb-3 text-sm font-medium">Filters</p>
          <div className="grid gap-6 lg:grid-cols-2">
            <RangeSlider
              className="w-full max-w-none"
              label="Avg. score range"
              min={0}
              max={10}
              step={0.1}
              value={scoreRange}
              onValueChange={setScoreRange}
              formatValue={(n) => n.toFixed(1)}
            />
            <RangeSlider
              className="w-full max-w-none"
              label="Total calls range"
              min={0}
              max={maxCallsBound}
              step={1}
              value={callsRange}
              onValueChange={setCallsRange}
              formatValue={(n) => String(Math.round(n))}
            />
            <p className="text-[11px] leading-snug text-muted-foreground lg:col-span-2">
              Drag both handles on each slider. Use the full range to include
              everyone.
            </p>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setScoreRange([0, 10]);
                setCallsRange([0, maxCallsBound]);
              }}
              disabled={!filtersActive}
            >
              Clear filters
            </Button>
            {filtersActive && data && (
              <span className="text-sm text-muted-foreground">
                Showing {filtered.length} of {data.length} members
              </span>
            )}
          </div>
        </div>

        <div className="overflow-x-auto rounded-md border border-border p-0">
          {isLoading ? (
            <div className="space-y-2 p-6">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : error ? (
            <p className="p-6 text-sm text-destructive">
              {error instanceof Error ? error.message : "Could not load team"}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-right tabular-nums">
                    Total calls
                  </TableHead>
                  <TableHead className="text-right tabular-nums">
                    Avg. score
                  </TableHead>
                  <TableHead className="w-[200px]">Role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="h-24 text-center text-muted-foreground"
                    >
                      {filtersActive && (data?.length ?? 0) > 0
                        ? "No team members match your filters."
                        : "No team members yet."}
                    </TableCell>
                  </TableRow>
                ) : (
                  pageRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">
                        {row.role === "employee" ? (
                          <Link
                            href={employeeActivityHref(row.id)}
                            className="text-primary underline-offset-2 hover:underline"
                          >
                            {row.full_name ?? "—"}
                          </Link>
                        ) : (
                          (row.full_name ?? "—")
                        )}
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
                      <TableCell>
                        <Select
                          value={row.role}
                          onValueChange={(v) => {
                            if (v === "admin" || v === "employee") {
                              mutation.mutate({ id: row.id, role: v });
                            }
                          }}
                          disabled={mutation.isPending}
                        >
                          <SelectTrigger className="w-[160px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="employee">Employee</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </div>
        {!isLoading && !error && (
          <TablePaginationBar
            page={page}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        )}
      </CardContent>
    </Card>
  );
}
