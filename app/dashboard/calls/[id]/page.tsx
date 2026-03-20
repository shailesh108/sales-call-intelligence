import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";
import { AudioPlayer } from "@/components/call/AudioPlayer";
import { CallSummary } from "@/components/call/CallSummary";
import { TalkTimeChart } from "@/components/call/TalkTimeChart";
import { AgentScoreCard } from "@/components/call/AgentScoreCard";
import { SentimentTimeline } from "@/components/call/SentimentTimeline";
import { ActionItems } from "@/components/call/ActionItems";
import { AIObservations } from "@/components/call/AIObservations";
import { DiscoveryCoverage } from "@/components/call/DiscoveryCoverage";
import { KeywordBadges } from "@/components/call/KeywordBadges";
import { CoachingNotes } from "@/components/call/CoachingNotes";
import { TranscriptPanel } from "@/components/call/TranscriptPanel";
import { AssignedEmployeeCard } from "@/components/call/AssignedEmployeeCard";
import { CallPipelineBanner } from "@/components/call/CallPipelineBanner";
import { employeeActivityHref } from "@/lib/admin/employeeActivityHref";
import { getProfile, isAdmin, isCustomer } from "@/lib/auth/profile";
import type { Call, CallAnalysis, ActionItem } from "@/types";

function asAnalysis(raw: unknown): CallAnalysis | null {
  if (!raw || typeof raw !== "object") return null;
  return raw as CallAnalysis;
}

export default async function CallDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("calls")
    .select("*, action_items(*)")
    .eq("id", params.id)
    .single();

  if (!data) notFound();

  const call = data as Call & { action_items: ActionItem[] };
  const isAssignedRep = user?.id === call.agent_user_id;
  const viewerProfile = user ? await getProfile(supabase, user.id) : null;
  const showEmployeeDetails =
    viewerProfile && isAdmin(viewerProfile) && call.agent_user_id;

  const [agentEmployeeProfile, uploaderProfile] = showEmployeeDetails
    ? await Promise.all([
        getProfile(supabase, call.agent_user_id as string),
        call.user_id && call.user_id !== call.agent_user_id
          ? getProfile(supabase, call.user_id)
          : Promise.resolve(null),
      ])
    : [null, null];

  const linkAgentActivity =
    !!showEmployeeDetails &&
    !!agentEmployeeProfile &&
    agentEmployeeProfile.role === "employee" &&
    !!call.agent_user_id;

  const isCustomerViewer = isCustomer(viewerProfile);
  const callsIndexHref = isCustomerViewer
    ? "/dashboard/customer"
    : "/dashboard/calls";
  const backLabel = isCustomerViewer ? "My calls" : "All calls";
  const customerTitle =
    call.customer_name?.trim() ||
    (isCustomerViewer ? "Your call" : "Customer");

  const analysis = asAnalysis(call.analysis);
  const items = (call.action_items ?? []).sort((a, b) =>
    a.item.localeCompare(b.item)
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <Link
            href={callsIndexHref}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "mb-2 -ml-2 inline-flex h-8 w-fit px-2"
            )}
          >
            ← {backLabel}
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight">
            {customerTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sales rep:{" "}
            {linkAgentActivity ? (
              <Link
                href={employeeActivityHref(call.agent_user_id as string)}
                className="font-medium text-primary underline-offset-2 hover:underline"
              >
                {call.agent_name}
              </Link>
            ) : (
              <span className="font-medium text-foreground">
                {call.agent_name}
              </span>
            )}
          </p>
          {(call.customer_phone?.trim() || call.customer_location?.trim()) && (
            <p className="mt-1 text-sm text-muted-foreground">
              {[call.customer_phone, call.customer_location]
                .map((s) => s?.trim())
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant="outline">{call.status}</Badge>
            {call.sentiment && (
              <Badge variant="secondary">{call.sentiment}</Badge>
            )}
            {isAssignedRep && (
              <Badge variant="default">Your customer call</Badge>
            )}
          </div>
        </div>
      </div>

      <CallPipelineBanner callId={call.id} initialStatus={call.status} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <AudioPlayer callId={call.id} />
          <CallSummary analysis={analysis} />
          <div className="grid gap-6 lg:grid-cols-2">
            <ActionItems items={items} />
            <AIObservations analysis={analysis} />
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <TalkTimeChart analysis={analysis} />
            <KeywordBadges call={call} />
          </div>
          <DiscoveryCoverage analysis={analysis} />
          <SentimentTimeline analysis={analysis} />
          <TranscriptPanel text={call.transcript} />
        </div>
        <div className="space-y-6">
          {showEmployeeDetails && agentEmployeeProfile && (
            <AssignedEmployeeCard
              agentProfile={agentEmployeeProfile}
              agentNameOnCall={call.agent_name}
              uploaderProfile={uploaderProfile}
              linkProfileToPerformance={
                agentEmployeeProfile.role === "employee"
              }
            />
          )}
          {!isCustomerViewer && (
            <>
              <AgentScoreCard analysis={analysis} />
              <CoachingNotes analysis={analysis} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
