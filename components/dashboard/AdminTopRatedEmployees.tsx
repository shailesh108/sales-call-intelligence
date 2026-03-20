"use client";

import Link from "next/link";
import { Medal } from "lucide-react";
import { employeeActivityHref } from "@/lib/admin/employeeActivityHref";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { TopRatedRow } from "@/lib/dashboard/adminAnalytics";

export function AdminTopRatedEmployees({ rows }: { rows: TopRatedRow[] }) {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Medal className="h-4 w-4 text-amber-600 dark:text-amber-500" />
          Top rated employees
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Who’s scoring highest on completed calls (higher is better).
        </p>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <p className="px-6 pb-6 text-sm text-muted-foreground">
            No scored calls yet. Once calls are analyzed, rankings appear here.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead>Employee</TableHead>
                <TableHead className="text-right">Avg. score</TableHead>
                <TableHead className="text-right">Calls</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, 8).map((row, i) => (
                <TableRow key={row.agent_user_id}>
                  <TableCell className="font-medium text-muted-foreground">
                    {i + 1}
                  </TableCell>
                  <TableCell className="font-medium">
                    <Link
                      href={employeeActivityHref(row.agent_user_id)}
                      className="text-primary underline-offset-2 hover:underline"
                    >
                      {row.full_name?.trim() || "—"}
                    </Link>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.avg_score.toFixed(1)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">
                    {row.analyzed_calls}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
