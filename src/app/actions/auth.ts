"use server";

import { cookies } from "next/headers";
import { redirect, RedirectType } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/utils/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getPostLoginPath, resolveUserRole } from "@/lib/auth/roles";

export type SignInState = { error: "invalid" | "credentials" | "unavailable" | null };
export type RegisterState = { error: "invalid" | "exists" | "unavailable" | null };

const credentialsSchema = z.object({
  email: z.email().trim(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional(),
  email: z.email().trim(),
  password: z.string().min(6).max(128),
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

export async function registerAction(
  _previous: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const rawPhone = String(formData.get("phone") ?? "").trim();
  const parsed = registerSchema.safeParse({
    fullName: String(formData.get("fullName") ?? "").trim(),
    phone: rawPhone || undefined,
    email: String(formData.get("email") ?? "").trim(),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "invalid" };

  const adminClient = getSupabaseAdmin();
  if (!adminClient) return { error: "unavailable" };

  const normalizedEmail = parsed.data.email.toLowerCase();
  const { fullName, phone, password } = parsed.data;

  let destination: string;
  try {
    const { data: created, error: createError } =
      await adminClient.auth.admin.createUser({
        email: normalizedEmail,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          phone: phone ?? null,
        },
        app_metadata: {
          role: "CLIENT",
          auto_confirmed: true,
        },
      });

    if (createError || !created.user) {
      const msg = createError?.message ?? "";
      const status = createError?.status;
      if (
        status === 422 ||
        /already.*registered|already.*exists|duplicate/i.test(msg)
      ) {
        return { error: "exists" };
      }
      return { error: "unavailable" };
    }

    await adminClient.from("User").upsert(
      {
        id: created.user.id,
        email: normalizedEmail,
        name: fullName,
        phone: phone ?? null,
        role: "CLIENT",
        updatedAt: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

    const supabase = createClient(await cookies());
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (signInError) return { error: "unavailable" };

    const nextPath = formData.get("next");
    destination = getPostLoginPath(
      "CLIENT",
      typeof nextPath === "string" ? nextPath : null,
    );
  } catch {
    return { error: "unavailable" };
  }

  redirect(destination, RedirectType.replace);
}
