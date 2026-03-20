import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isAdmin } from "@/lib/auth/profile";
import { EmployeePerformanceTable } from "@/components/admin/EmployeePerformanceTable";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export default async function AdminPerformancePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const profile = await getProfile(supabase, user.id);
  if (!isAdmin(profile)) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/dashboard"
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "mb-2 -ml-2 inline-flex h-8 w-fit px-2"
            )}
          >
            ← Overview
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight">
            Employee performance
          </h1>
          <p className="mt-1 text-muted-foreground">
            Review scores, volume, and open follow-ups. Send a coaching note when
            someone needs extra support.
          </p>
        </div>
        <Link
          href="/dashboard/admin/team"
          className={cn(buttonVariants({ variant: "outline" }), "shrink-0")}
        >
          Team &amp; roles
        </Link>
      </div>

      <EmployeePerformanceTable />
    </div>
  );
}
