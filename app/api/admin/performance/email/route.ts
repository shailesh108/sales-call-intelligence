import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getProfile, isAdmin } from "@/lib/auth/profile";
import { sendLowPerformanceEmail } from "@/lib/email/sendPerformanceEmail";
import { LOW_PERFORMANCE_SCORE_THRESHOLD } from "@/lib/dashboard/performanceConstants";

export async function POST(req: Request) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const me = await getProfile(supabase, user.id);
  if (!isAdmin(me)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json()) as { employeeId?: string };
  const employeeId = body.employeeId?.trim();
  if (!employeeId) {
    return NextResponse.json({ error: "employeeId required" }, { status: 400 });
  }

  const { data: profile, error: pErr } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", employeeId)
    .maybeSingle();

  if (pErr || !profile) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }
  if (profile.role !== "employee") {
    return NextResponse.json(
      { error: "Coaching emails are only for employee accounts" },
      { status: 400 }
    );
  }

  const service = createServiceClient();
  const { data: authUser, error: uErr } =
    await service.auth.admin.getUserById(employeeId);
  if (uErr || !authUser.user?.email) {
    return NextResponse.json(
      { error: "Could not resolve employee email" },
      { status: 400 }
    );
  }

  const { data: callRows } = await supabase
    .from("calls")
    .select("overall_score, status")
    .eq("agent_user_id", employeeId);

  let total = 0;
  let sum = 0;
  let scored = 0;
  for (const c of callRows ?? []) {
    total += 1;
    if (c.status === "DONE" && c.overall_score != null) {
      sum += c.overall_score;
      scored += 1;
    }
  }
  const avgScore = scored > 0 ? sum / scored : null;

  const low =
    scored > 0 &&
    avgScore != null &&
    avgScore < LOW_PERFORMANCE_SCORE_THRESHOLD;
  if (!low) {
    return NextResponse.json(
      {
        error: `Email is only available when average score is below ${LOW_PERFORMANCE_SCORE_THRESHOLD} (with at least one scored call).`,
      },
      { status: 400 }
    );
  }

  const { data: rawItems } = await supabase
    .from("action_items")
    .select("id, item, deadline, call_id")
    .eq("owner", "agent")
    .eq("done", false);

  const callIds = Array.from(
    new Set((rawItems ?? []).map((i) => i.call_id))
  );
  const { data: calls } =
    callIds.length > 0
      ? await supabase
          .from("calls")
          .select("id, agent_user_id")
          .in("id", callIds)
      : { data: [] as { id: string; agent_user_id: string }[] };

  const agentByCall = new Map(
    (calls ?? []).map((c) => [c.id, c.agent_user_id])
  );

  const taskLines: string[] = [];
  let openAgentTasks = 0;
  for (const row of rawItems ?? []) {
    if (agentByCall.get(row.call_id) !== employeeId) continue;
    openAgentTasks += 1;
    if (taskLines.length < 12) {
      const line = row.deadline
        ? `${row.item} (due: ${row.deadline})`
        : row.item;
      taskLines.push(line);
    }
  }

  const result = await sendLowPerformanceEmail({
    to: authUser.user.email,
    employeeName: profile.full_name?.trim() || authUser.user.email,
    totalCalls: total,
    avgScore,
    openAgentTasks,
    taskLines:
      taskLines.length > 0
        ? taskLines
        : ["(No open agent tasks in the system right now.)"],
  });

  if (!result.ok) {
    if (result.code === "not_configured") {
      return NextResponse.json(
        {
          error:
            "Outbound email isn’t set up yet. Ask your administrator to configure it.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: result.message ?? "Failed to send email" },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true });
}
