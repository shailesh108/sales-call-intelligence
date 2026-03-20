import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "@/types";

export type Profile = {
  id: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
};

export async function getProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, role, created_at")
    .eq("id", userId)
    .single();

  if (error || !data) return null;
  return data as Profile;
}

export function isAdmin(profile: Profile | null): boolean {
  return profile?.role === "admin";
}

export function isCustomer(profile: Profile | null): boolean {
  return profile?.role === "customer";
}

/** Admin or employee (internal team); not customer portal users. */
export function isStaff(profile: Profile | null): boolean {
  return profile?.role === "admin" || profile?.role === "employee";
}
