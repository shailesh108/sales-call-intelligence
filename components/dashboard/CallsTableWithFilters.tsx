"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RangeSlider } from "@/components/ui/range-slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CallsTable } from "@/components/dashboard/CallsTable";
import { DEFAULT_TABLE_PAGE_SIZE } from "@/hooks/use-table-pagination";
import {
  defaultCallsFilterState,
  filterCalls,
  hasActiveCallsFilters,
  type CallsFilterState,
} from "@/lib/dashboard/filterCalls";
import type { Call } from "@/types";

export function CallsTableWithFilters({
  calls,
  title = "All calls",
  employeeOptions,
  showEmployeeFilter,
  linkAgentToPerformance = false,
}: {
  calls: Call[];
  title?: string;
  employeeOptions: { id: string; full_name: string | null }[];
  showEmployeeFilter: boolean;
  /** Admin: agent column links to employee activity dashboard. */
  linkAgentToPerformance?: boolean;
}) {
  const [f, setF] = useState<CallsFilterState>(defaultCallsFilterState);

  const filtered = useMemo(() => filterCalls(calls, f), [calls, f]);

  const active = hasActiveCallsFilters(f);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
        <p className="mb-3 text-sm font-medium">Filters</p>
        <div className="grid min-w-0 gap-4 lg:grid-cols-12">
          {showEmployeeFilter && (
            <div className="min-w-0 space-y-2 lg:col-span-2">
              <Label htmlFor="filter-employee">Employee</Label>
              <Select
                value={f.employeeId || "all"}
                onValueChange={(v) =>
                  setF((s) => ({
                    ...s,
                    employeeId: !v || v === "all" ? "" : v,
                  }))
                }
              >
                <SelectTrigger id="filter-employee" className="w-full min-w-0">
                  <SelectValue placeholder="All employees" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All employees</SelectItem>
                  {employeeOptions.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.full_name?.trim() || e.id.slice(0, 8) + "…"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2 lg:col-span-2">
            <Label htmlFor="filter-sentiment">Sentiment</Label>
            <Select
              value={f.sentiment}
              onValueChange={(v) =>
                setF((s) => ({
                  ...s,
                  sentiment: v as CallsFilterState["sentiment"],
                }))
              }
            >
              <SelectTrigger id="filter-sentiment">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="Positive">Positive</SelectItem>
                <SelectItem value="Neutral">Neutral</SelectItem>
                <SelectItem value="Negative">Negative</SelectItem>
                <SelectItem value="Unknown">Unknown</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col items-start lg:col-span-3">
            <RangeSlider
              label="Score range"
              min={0}
              max={10}
              step={0.1}
              value={f.scoreRange}
              onValueChange={(next) =>
                setF((s) => ({ ...s, scoreRange: next }))
              }
              formatValue={(n) => n.toFixed(1)}
            />
            <p className="mt-0.5 max-w-[11rem] text-[11px] leading-snug text-muted-foreground">
              Use the full range to include every score
            </p>
          </div>
          <div className="space-y-2 lg:col-span-3">
            <Label htmlFor="filter-from">From date</Label>
            <Input
              id="filter-from"
              type="date"
              value={f.dateFrom}
              onChange={(e) =>
                setF((s) => ({ ...s, dateFrom: e.target.value }))
              }
            />
          </div>
          <div className="space-y-2 lg:col-span-2">
            <Label htmlFor="filter-to">To date</Label>
            <Input
              id="filter-to"
              type="date"
              value={f.dateTo}
              onChange={(e) =>
                setF((s) => ({ ...s, dateTo: e.target.value }))
              }
            />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setF(defaultCallsFilterState())}
            disabled={!active}
          >
            Clear filters
          </Button>
          {active && (
            <span className="text-sm text-muted-foreground">
              Showing {filtered.length} of {calls.length} calls
            </span>
          )}
        </div>
      </div>

      <CallsTable
        calls={filtered}
        title={title}
        linkAgentToPerformance={linkAgentToPerformance}
        emptyMessage={
          active && calls.length > 0
            ? "No calls match your filters."
            : undefined
        }
        pageSize={DEFAULT_TABLE_PAGE_SIZE}
      />
    </div>
  );
}
