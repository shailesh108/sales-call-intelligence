import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isAdmin, isCustomer } from "@/lib/auth/profile";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { SentimentChart } from "@/components/dashboard/SentimentChart";
import { TopKeywords } from "@/components/dashboard/TopKeywords";
import { CallsTable } from "@/components/dashboard/CallsTable";
import { UploadCallDialog } from "@/components/dashboard/UploadCallDialog";
import { AdminTopRatedEmployees } from "@/components/dashboard/AdminTopRatedEmployees";
import { CallVolumeChart } from "@/components/dashboard/CallVolumeChart";
import { countOngoingCalls, topRatedEmployees } from "@/lib/dashboard/adminAnalytics";
import type { Call } from "@/types";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const viewerProfile = user ? await getProfile(supabase, user.id) : null;
  if (isCustomer(viewerProfile)) {
    redirect("/dashboard/customer");
  }
  const admin = isAdmin(viewerProfile);

  const { data: rows } = await supabase
    .from("calls")
    .select("*")
    .order("created_at", { ascending: false });

  const calls = (rows ?? []) as Call[];

  const agentIds = Array.from(
    new Set(calls.map((c) => c.agent_user_id).filter(Boolean) as string[])
  );

  const nameByAgentId = new Map<string, string | null>();
  if (admin && agentIds.length > 0) {
    const { data: profs } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", agentIds);
    if (profs) {
      for (const p of profs) {
        nameByAgentId.set(p.id, p.full_name);
      }
    }
  }

  const ongoingCount = admin ? countOngoingCalls(calls) : undefined;
  const topRated = admin
    ? topRatedEmployees(calls, nameByAgentId)
    : [];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Overview</h1>
          <p className="mt-1 text-muted-foreground">
            Track calls, trends, and team performance in one place.
          </p>
        </div>
        <UploadCallDialog />
      </div>

      <StatsCards calls={calls} ongoingCount={ongoingCount} />

      <div className={admin ? "grid gap-6 lg:grid-cols-2" : "grid gap-6"}>
        {admin && <AdminTopRatedEmployees rows={topRated} />}
        <CallVolumeChart
          calls={calls.map((c) => ({ created_at: c.created_at }))}
          scope={admin ? "team" : "mine"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SentimentChart calls={calls} />
        <TopKeywords calls={calls} />
      </div>

      <CallsTable
        calls={calls}
        linkAgentToPerformance={admin}
        callsListHref="/dashboard/calls"
      />
    </div>
  );
}
