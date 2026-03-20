import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile, isAdmin, isCustomer } from "@/lib/auth/profile";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const profile = await getProfile(supabase, user.id);

  return (
    <AppShell
      userEmail={user.email}
      profile={profile}
      admin={isAdmin(profile)}
      customer={isCustomer(profile)}
    >
      {children}
    </AppShell>
  );
}
