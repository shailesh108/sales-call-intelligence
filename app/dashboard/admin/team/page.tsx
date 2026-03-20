import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isAdmin } from "@/lib/auth/profile";
import { AddEmployeeForm } from "@/components/admin/AddEmployeeForm";
import { TeamTable } from "@/components/admin/TeamTable";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export default async function AdminTeamPage() {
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
    <div className="mx-auto max-w-5xl space-y-6">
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
            Team & roles
          </h1>
          <p className="mt-1 text-muted-foreground">
            Invite people, set who’s an admin, and keep your roster up to date.
          </p>
        </div>
        <Link
          href="/dashboard/admin/performance"
          className={cn(buttonVariants({ variant: "outline" }), "shrink-0")}
        >
          Employee performance
        </Link>
      </div>
      <AddEmployeeForm />
      <TeamTable />
    </div>
  );
}
