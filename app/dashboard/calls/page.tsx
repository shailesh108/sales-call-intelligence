import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isAdmin, isCustomer } from "@/lib/auth/profile";
import { CallsTableWithFilters } from "@/components/dashboard/CallsTableWithFilters";
import { UploadCallDialog } from "@/components/dashboard/UploadCallDialog";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";
import type { Call } from "@/types";

export default async function CallsPage() {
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

  let employeeOptions: { id: string; full_name: string | null }[] = [];
  if (admin) {
    const { data: profs } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "employee")
      .order("full_name", { ascending: true, nullsFirst: false });
    employeeOptions = profs ?? [];
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Calls</h1>
          <p className="mt-1 text-muted-foreground">
            Browse and filter your team’s calls. You only see what your role
            allows.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "outline" }), "inline-flex")}
          >
            Back to overview
          </Link>
          <UploadCallDialog />
        </div>
      </div>
      <CallsTableWithFilters
        calls={calls}
        title="All calls"
        employeeOptions={employeeOptions}
        showEmployeeFilter={admin}
        linkAgentToPerformance={admin}
      />
    </div>
  );
}
