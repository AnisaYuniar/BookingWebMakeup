"use server";

import { cookies } from "next/headers";
import { redirect, RedirectType } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/utils/supabase/server";
import { getPostLoginPath, resolveUserRole } from "@/lib/auth/roles";

export type SignInState = { error: "invalid" | "credentials" | "unavailable" | null };

const credentialsSchema = z.object({
  email: z.email().trim(),
  password: z.string().min(6),
});

export async function signInAction(
  _previous: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const credentials = credentialsSchema.safeParse({
    email: String(formData.get("email") ?? "").trim(),
    password: formData.get("password"),
  });
  if (!credentials.success) return { error: "invalid" };

  let destination: string;
  try {
    const supabase = createClient(await cookies());
    const { data, error } = await supabase.auth.signInWithPassword(credentials.data);
    if (error || !data.user) {
      const unavailable = error && (!error.status || error.status >= 500 || error.status === 429);
      return { error: unavailable ? "unavailable" : "credentials" };
    }
    const { data: row, error: profileError } = await supabase
      .from("User")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();
    if (profileError) return { error: "unavailable" };
    const role = resolveUserRole(data.user.app_metadata?.role, row?.role);
    const nextPath = formData.get("next");
    destination = getPostLoginPath(role, typeof nextPath === "string" ? nextPath : null);
  } catch {
    return { error: "unavailable" };
  }
  redirect(destination, RedirectType.replace);
}
