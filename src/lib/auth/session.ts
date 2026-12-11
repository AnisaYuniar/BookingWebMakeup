import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { resolveUserRole, type AppRole } from "@/lib/auth/roles";

export type UserProfile = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: AppRole;
};

export type AuthContext = {
  user: User;
  role: AppRole;
  profile: UserProfile;
};

export async function getAuthContext(): Promise<AuthContext | null> {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error && (!error.status || error.status >= 500 || error.status === 429)) {
    throw error;
  }

  if (error || !user) {
    return null;
  }

  const { data: row } = await supabase
    .from("User")
    .select("id, email, name, phone, role")
    .eq("id", user.id)
    .maybeSingle();

  let dbRow = row;
  if (!dbRow) {
    const adminClient = getSupabaseAdmin();
    if (adminClient) {
      const { data: adminFetched } = await adminClient
        .from("User")
        .select("id, email, name, phone, role")
        .eq("id", user.id)
        .maybeSingle();
      dbRow = adminFetched;
    }
  }

  const role = resolveUserRole(user.app_metadata?.role, dbRow?.role);
  const fallbackName =
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Klien";

  return {
    user,
    role,
    profile: {
      id: user.id,
      email: dbRow?.email ?? user.email ?? "",
      name: dbRow?.name ?? fallbackName,
      phone: dbRow?.phone ?? (user.user_metadata?.phone as string | undefined) ?? null,
      role,
    },
  };
}

export async function requireUser(nextPath = "/dashboard"): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return ctx;
}

export async function requireAdmin(nextPath = "/admin"): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  if (ctx.role !== "ADMIN") {
    redirect("/dashboard");
  }
  return ctx;
}

export async function assertAdmin(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    throw new Error("Unauthorized");
  }
  if (ctx.role !== "ADMIN") {
    throw new Error("Forbidden");
  }
  return ctx;
}
