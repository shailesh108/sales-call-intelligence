import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getProfile, isAdmin } from "@/lib/auth/profile";
import type {
  AgentActionItem,
  EmployeePerformanceRow,
} from "@/lib/dashboard/employeePerformance";

export async function GET() {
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

  const { data: profiles, error: pErr } = await supabase
    .from("profiles")
    .select("id, full_name, role, created_at")
    .eq("role", "employee")
    .order("full_name", { ascending: true });

  if (pErr) {
    return NextResponse.json({ error: pErr.message }, { status: 500 });
  }

  const employees = profiles ?? [];
  const employeeIds = employees.map((p) => p.id);
  if (employeeIds.length === 0) {
    return NextResponse.json([] satisfies EmployeePerformanceRow[]);
  }

  const listRes = await createServiceClient().auth.admin.listUsers({
    page: 1,
    perPage: 500,
  });
  if (listRes.error) {
    return NextResponse.json(
      { error: listRes.error.message },
      { status: 500 }
    );
  }
  const emailById = new Map(
    (listRes.data?.users ?? []).map((u) => [u.id, u.email ?? null])
  );

  type Agg = { total: number; sumScore: number; scoredCount: number };
  const statsById = new Map<string, Agg>();
  for (const id of employeeIds) {
    statsById.set(id, { total: 0, sumScore: 0, scoredCount: 0 });
  }

  const { data: callRows } = await supabase
    .from("calls")
    .select("agent_user_id, overall_score, status")
    .in("agent_user_id", employeeIds);

  for (const c of callRows ?? []) {
    if (!c.agent_user_id) continue;
    const st = statsById.get(c.agent_user_id);
    if (!st) continue;
    st.total += 1;
    if (c.status === "DONE" && c.overall_score != null) {
      st.sumScore += c.overall_score;
      st.scoredCount += 1;
    }
  }

  const { data: rawItems, error: aiErr } = await supabase
    .from("action_items")
    .select("id, item, deadline, call_id")
    .eq("owner", "agent")
    .eq("done", false);

  if (aiErr) {
    return NextResponse.json({ error: aiErr.message }, { status: 500 });
  }

  const callIds = Array.from(
    new Set((rawItems ?? []).map((i) => i.call_id))
  );
  let callMeta = new Map<
    string,
    { agent_user_id: string; created_at: string }
  >();

  if (callIds.length > 0) {
    const { data: calls, error: cErr } = await supabase
      .from("calls")
      .select("id, agent_user_id, created_at")
      .in("id", callIds);

    if (cErr) {
      return NextResponse.json({ error: cErr.message }, { status: 500 });
    }
    callMeta = new Map(
      (calls ?? []).map((c) => [
        c.id,
        { agent_user_id: c.agent_user_id as string, created_at: c.created_at },
      ])
    );
  }

  const itemsByAgent = new Map<string, AgentActionItem[]>();
  const openCountByAgent = new Map<string, number>();
  for (const id of employeeIds) {
    itemsByAgent.set(id, []);
    openCountByAgent.set(id, 0);
  }

  for (const row of rawItems ?? []) {
    const meta = callMeta.get(row.call_id);
    if (!meta) continue;
    if (!employeeIds.includes(meta.agent_user_id)) continue;
    const aid = meta.agent_user_id;
    openCountByAgent.set(aid, (openCountByAgent.get(aid) ?? 0) + 1);
    const list = itemsByAgent.get(aid) ?? [];
    if (list.length >= 25) continue;
    list.push({
      id: row.id,
      item: row.item,
      deadline: row.deadline,
      call_id: row.call_id,
      call_created_at: meta.created_at,
    });
    itemsByAgent.set(aid, list);
  }

  const merged: EmployeePerformanceRow[] = employees.map((p) => {
    const st = statsById.get(p.id) ?? {
      total: 0,
      sumScore: 0,
      scoredCount: 0,
    };
    return {
      id: p.id,
      full_name: p.full_name,
      email: emailById.get(p.id) ?? null,
      total_calls: st.total,
      avg_score: st.scoredCount > 0 ? st.sumScore / st.scoredCount : null,
      scored_calls: st.scoredCount,
      open_agent_actions: openCountByAgent.get(p.id) ?? 0,
      agent_action_items: itemsByAgent.get(p.id) ?? [],
    };
  });

  return NextResponse.json(merged);
}
