"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "nextjs-toploader/app";
import { Upload, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { WaveformAnimation } from "@/components/call/WaveformAnimation";
import { UploadPipelineCopy } from "@/components/call/PipelineProgressCopy";
import { employeeActivityHref } from "@/lib/admin/employeeActivityHref";

type Emp = { id: string; full_name: string | null; role: string };

function employeePlaceholder(employeesLength: number) {
  return employeesLength === 0
    ? "No employees yet — add one in Team & roles"
    : "Select employee";
}

export function UploadCallDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [canAssignOthers, setCanAssignOthers] = useState(false);
  const [employees, setEmployees] = useState<Emp[]>([]);
  const [agentUserId, setAgentUserId] = useState<string>("");
  const [agentName, setAgentName] = useState("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/employees");
        const json = (await res.json()) as {
          canAssignOthers?: boolean;
          employees?: Emp[];
          error?: string;
        };
        if (!res.ok) {
          toast.error(json.error ?? "Could not load team");
          return;
        }
        if (cancelled) return;
        setCanAssignOthers(!!json.canAssignOthers);
        const list = json.employees ?? [];
        setEmployees(list);
        if (list.length > 0) {
          const first = list[0];
          setAgentUserId(first.id);
          setAgentName(first.full_name?.trim() || "");
        }
      } catch {
        toast.error("Could not load team");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  function onEmployeeChange(id: string) {
    setAgentUserId(id);
    const row = employees.find((e) => e.id === id);
    if (row?.full_name?.trim()) {
      setAgentName(row.full_name.trim());
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const audio = form.get("audio") as File | null;
    const name = (form.get("agentName") as string)?.trim();

    if (!audio?.size) {
      toast.error("Choose an audio file");
      setLoading(false);
      return;
    }
    if (!name) {
      toast.error("Enter the agent display name for analysis");
      setLoading(false);
      return;
    }
    if (canAssignOthers && !agentUserId) {
      toast.error("Select which employee this call is for");
      setLoading(false);
      return;
    }
    if (canAssignOthers && employees.length === 0) {
      toast.error("Add an employee first (Team & roles)");
      setLoading(false);
      return;
    }

    const body = new FormData();
    body.set("audio", audio);
    body.set("agentName", name);
    const custName = (form.get("customerName") as string)?.trim();
    const custPhone = (form.get("customerPhone") as string)?.trim();
    const custLoc = (form.get("customerLocation") as string)?.trim();
    const custEmail = (form.get("customerEmail") as string)?.trim();
    if (custName) body.set("customerName", custName);
    if (custPhone) body.set("customerPhone", custPhone);
    if (custLoc) body.set("customerLocation", custLoc);
    if (custEmail) body.set("customerEmail", custEmail);
    if (canAssignOthers && agentUserId) {
      body.set("agentUserId", agentUserId);
    }

    try {
      const res = await fetch("/api/calls", { method: "POST", body });
      const json = (await res.json()) as { callId?: string; error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Upload failed");
        return;
      }
      toast.success("Call processed successfully");
      setOpen(false);
      (e.target as HTMLFormElement).reset();
      setAgentName("");
      router.refresh();
      if (json.callId) {
        router.push(`/dashboard/calls/${json.callId}`);
      }
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  }

  const ph = employeePlaceholder(employees.length);

  return (
    <>
      <Button type="button" className="gap-2" onClick={() => setOpen(true)}>
        <Upload className="h-4 w-4" />
        Upload call
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next && loading) return;
          setOpen(next);
        }}
      >
        <DialogContent
          showCloseButton={!loading}
          className={cn(
            // `relative` for loading overlay; `!flex` overrides base `grid` so scroll + footer work
            "relative !flex !max-h-[calc(100dvh-2rem)] !flex-col !gap-0 !overflow-hidden !p-0 sm:!max-h-[min(90dvh,calc(100dvh-2rem))] sm:max-w-lg"
          )}
        >
          <DialogHeader
            className={cn(
              "shrink-0 space-y-2 px-4 pt-4 pb-2",
              loading && "opacity-40"
            )}
          >
            <DialogTitle>Upload recording</DialogTitle>
            <DialogDescription>
              Upload a recording to transcribe and analyze. It’s tied to the
              selected team member so they can review their customer calls.
            </DialogDescription>
          </DialogHeader>

          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(e) => void onSubmit(e)}
          >
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 pb-2">
              {canAssignOthers && (
                <div className="space-y-2">
                  <Label htmlFor="agentUser">Assign to</Label>
                  <Select
                    value={agentUserId}
                    onValueChange={(v) => {
                      if (v) onEmployeeChange(v);
                    }}
                    required
                    disabled={loading || employees.length === 0}
                  >
                    <SelectTrigger id="agentUser" className="h-auto w-full min-w-0 max-w-full">
                      <SelectValue placeholder={ph}>
                        {(value: string | null) => {
                          if (value == null || value === "") {
                            return ph;
                          }
                          const row = employees.find((e) => e.id === value);
                          return (
                            row?.full_name?.trim() ||
                            `${value.slice(0, 8)}…`
                          );
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {employees.map((emp) => (
                        <SelectItem key={emp.id} value={emp.id}>
                          {emp.full_name?.trim() || emp.id.slice(0, 8) + "…"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {agentUserId && (
                    <p className="text-xs text-muted-foreground">
                      <Link
                        href={employeeActivityHref(agentUserId)}
                        className="font-medium text-primary underline-offset-2 hover:underline"
                      >
                        View this employee&apos;s activity
                      </Link>
                    </p>
                  )}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="agentName">Rep name on the report</Label>
                <Input
                  id="agentName"
                  name="agentName"
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  placeholder="e.g. Jordan Lee"
                  required
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="customerName">Customer name</Label>
                <Input
                  id="customerName"
                  name="customerName"
                  placeholder="Who you spoke with"
                  required
                  disabled={loading}
                  autoComplete="name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="customerPhone">Customer phone</Label>
                <Input
                  id="customerPhone"
                  name="customerPhone"
                  type="tel"
                  placeholder="+1 …"
                  required
                  disabled={loading}
                  autoComplete="tel"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="customerLocation">Customer location</Label>
                <Input
                  id="customerLocation"
                  name="customerLocation"
                  placeholder="City, region, or territory"
                  required
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="customerEmail">Customer portal email (optional)</Label>
                <Input
                  id="customerEmail"
                  name="customerEmail"
                  type="email"
                  placeholder="Same email they use to sign in"
                  disabled={loading}
                  autoComplete="email"
                />
                <p className="text-xs text-muted-foreground">
                  If set, a customer account with this email can open this call
                  under My calls.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="audio">Audio file</Label>
                <Input
                  id="audio"
                  name="audio"
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.webm"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border bg-muted/40 px-4 py-3 sm:flex-row sm:justify-end sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading} className="gap-2">
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Working…
                  </>
                ) : (
                  "Upload & analyze"
                )}
              </Button>
            </div>
          </form>

          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 rounded-xl bg-background/95 p-6 text-center shadow-[inset_0_0_0_1px] shadow-border/80 backdrop-blur-sm"
            >
              <WaveformAnimation />
              <UploadPipelineCopy active />
              <p className="max-w-[16rem] text-[11px] leading-relaxed text-muted-foreground">
                Longer recordings take more time. You can leave this tab open —
                we&apos;ll take you to the call when it&apos;s ready.
              </p>
            </motion.div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
