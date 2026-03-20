import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isCustomer } from "@/lib/auth/profile";
import { CallsTable } from "@/components/dashboard/CallsTable";
import type { Call } from "@/types";

export default async function CustomerDashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const profile = user ? await getProfile(supabase, user.id) : null;
  if (!isCustomer(profile)) {
    redirect("/dashboard");
  }

  const { data: rows } = await supabase
    .from("calls")
    .select("*")
    .order("created_at", { ascending: false });

  const calls = (rows ?? []) as Call[];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">My calls</h1>
        <p className="mt-1 text-muted-foreground">
          Calls your sales team shared with your email. Open one for summary,
          recording, and follow-ups.
        </p>
      </div>
      <CallsTable
        calls={calls}
        title="Your call history"
        mode="customer"
        emptyMessage="No calls yet. When your rep uploads a recording and adds your email, it will show up here."
      />
    </div>
  );
}
