import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { format } from "date-fns";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getProfile, isAdmin } from "@/lib/auth/profile";
import { EmployeeActivityDashboard } from "@/components/admin/EmployeeActivityDashboard";
import { EmployeeCoachEmailButton } from "@/components/admin/EmployeeCoachEmailButton";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";
import { LOW_PERFORMANCE_SCORE_THRESHOLD } from "@/lib/dashboard/performanceConstants";
import type { Call } from "@/types";

export default async function AdminEmployeePerformancePage({
  params,
}: {
  params: { employeeId: string };
}) {
  const { employeeId } = params;

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const viewer = await getProfile(supabase, user.id);
  if (!isAdmin(viewer)) {
    redirect("/dashboard");
  }

  const profile = await getProfile(supabase, employeeId);
  if (!profile || profile.role !== "employee") {
    notFound();
  }

  const { data: rows, error: callsErr } = await supabase
    .from("calls")
    .select("*")
    .eq("agent_user_id", employeeId)
    .order("created_at", { ascending: false });

  if (callsErr) {
    throw new Error(callsErr.message);
  }

  const calls = (rows ?? []) as Call[];

  const callIds = calls.map((c) => c.id);
  const { data: taskRows } =
    callIds.length > 0
      ? await supabase
          .from("action_items")
          .select("id, item, deadline, call_id")
          .in("call_id", callIds)
          .eq("owner", "agent")
          .eq("done", false)
      : { data: [] };

  const openAgentTasks = (taskRows ?? []).map((t) => ({
    id: t.id,
    item: t.item,
    deadline: t.deadline,
    call_id: t.call_id,
  }));

  let email: string | null = null;
  try {
    const service = createServiceClient();
    const { data: authData } = await service.auth.admin.getUserById(employeeId);
    email = authData.user?.email ?? null;
  } catch {
    email = null;
  }

  const scored = calls.filter(
    (c) => c.status === "DONE" && c.overall_score != null
  );
  const avgScore =
    scored.length > 0
      ? scored.reduce((a, c) => a + (c.overall_score ?? 0), 0) / scored.length
      : null;
  const canSendCoachEmail =
    scored.length > 0 &&
    avgScore != null &&
    avgScore < LOW_PERFORMANCE_SCORE_THRESHOLD;

  let joinedLabel = "—";
  try {
    joinedLabel = format(new Date(profile.created_at), "MMM d, yyyy");
  } catch {
    /* ignore */
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 space-y-1">
          <Link
            href="/dashboard/admin/performance"
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "mb-1 -ml-2 inline-flex h-8 w-fit px-2"
            )}
          >
            ← All employees
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight">
            {profile.full_name ?? "Employee"}
          </h1>
          <p className="text-muted-foreground">
            {email ?? "No email on file"} · Joined {joinedLabel}
          </p>
          <p className="text-sm text-muted-foreground">
            Calls and insights for this team member.
          </p>
        </div>
        <EmployeeCoachEmailButton
          employeeId={employeeId}
          email={email}
          enabled={canSendCoachEmail}
        />
      </div>

      <EmployeeActivityDashboard
        calls={calls}
        openAgentTasks={openAgentTasks}
      />
    </div>
  );
}
