import type { Metadata } from "next";
import { LoginClient } from "@/components/pages/LoginClient";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { getPostLoginPath } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "My Bookings & Akun Klien",
  description:
    "Masuk atau daftar akun klien Make Up by Nicha untuk menyinkronkan profil reservasi dan memantau tiket sesi makeup Anda.",
  alternates: { canonical: "/login" },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const nextPath = typeof params.next === "string" ? params.next : null;
  let context = null;
  let authUnavailable = false;
  try {
    context = await getAuthContext();
  } catch {
    authUnavailable = true;
  }
  if (context) redirect(getPostLoginPath(context.role, nextPath));
  return <LoginClient nextPath={nextPath} authUnavailable={authUnavailable} />;
}
