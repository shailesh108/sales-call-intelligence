import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getProfile, isAdmin } from "@/lib/auth/profile";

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

  const body = (await req.json()) as {
    email?: string;
    password?: string;
    fullName?: string;
  };

  const email = body.email?.trim().toLowerCase();
  const password = body.password;
  const fullName = body.fullName?.trim() ?? "";

  if (!email || !password || password.length < 8) {
    return NextResponse.json(
      { error: "Email and password (min 8 characters) are required" },
      { status: 400 }
    );
  }

  const service = createServiceClient();
  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    id: data.user?.id,
    email: data.user?.email,
  });
}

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

  const [{ data: profiles, error }, listRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, role, created_at")
      .order("created_at", { ascending: true }),
    createServiceClient().auth.admin.listUsers({ page: 1, perPage: 500 }),
  ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (listRes.error) {
    return NextResponse.json(
      { error: listRes.error.message },
      { status: 500 }
    );
  }

  const emailById = new Map(
    (listRes.data?.users ?? []).map((u) => [u.id, u.email ?? null])
  );

  const profileIds = (profiles ?? []).map((p) => p.id);
  type Agg = { total: number; sumScore: number; scoredCount: number };
  const statsById = new Map<string, Agg>();
  for (const id of profileIds) {
    statsById.set(id, { total: 0, sumScore: 0, scoredCount: 0 });
  }

  if (profileIds.length > 0) {
    const { data: callRows } = await supabase
      .from("calls")
      .select("agent_user_id, overall_score, status")
      .in("agent_user_id", profileIds);

    for (const c of callRows ?? []) {
      const st = statsById.get(c.agent_user_id);
      if (!st) continue;
      st.total += 1;
      if (c.status === "DONE" && c.overall_score != null) {
        st.sumScore += c.overall_score;
        st.scoredCount += 1;
      }
    }
  }

  const merged = (profiles ?? []).map((p) => {
    const st = statsById.get(p.id) ?? {
      total: 0,
      sumScore: 0,
      scoredCount: 0,
    };
    return {
      ...p,
      email: emailById.get(p.id) ?? null,
      total_calls: st.total,
      avg_score: st.scoredCount > 0 ? st.sumScore / st.scoredCount : null,
    };
  });

  return NextResponse.json(merged);
}
