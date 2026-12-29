import { getAdminClient } from "@/lib/supabase/admin";

export type LnlRole = "lnl_admin" | "lnl_auditor" | "lnl_annotator";

export async function isSuperAdmin(userId: string): Promise<boolean> {
  const adminClient = getAdminClient();
  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();
  return profile?.role === "admin";
}

export async function isLnlAdmin(userId: string): Promise<boolean> {
  const adminClient = getAdminClient();

  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  if (profile?.role === "admin") return true;

  const { data: lnlRole } = await adminClient
    .from("lnl_user_roles")
    .select("role")
    .eq("user_id", userId)
    .single();

  return lnlRole?.role === "lnl_admin";
}
