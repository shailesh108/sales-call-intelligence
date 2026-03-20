import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isAdmin } from "@/lib/auth/profile";

/** Employees list for upload assignment: admins get all employees; others get self only. */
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
  if (!me) {
    return NextResponse.json({ error: "No profile" }, { status: 403 });
  }

  if (isAdmin(me)) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("role", "employee")
      .order("full_name", { ascending: true, nullsFirst: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      canAssignOthers: true,
      employees: data ?? [],
    });
  }

  if (me.role !== "employee") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({
    canAssignOthers: false,
    employees: [
      { id: user.id, full_name: me.full_name, role: "employee" as const },
    ],
  });
}
