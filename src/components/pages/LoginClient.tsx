"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { ArrowRight, SignOut, Ticket, UserCheck } from "@phosphor-icons/react";
import { useLocale } from "@/lib/i18n/context";
import { formatIdr } from "@/lib/format";
import { loadBookingTickets, type BookingTicket } from "@/lib/booking/tickets";
import { getPostLoginPath, resolveUserRole, type AppRole } from "@/lib/auth/roles";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

type AuthMode = "signin" | "register";

export function LoginClient() {
  const router = useRouter();
  const { locale, dict } = useLocale();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<AppRole>("CLIENT");
  const [tickets, setTickets] = useState<BookingTicket[]>([]);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  useEffect(() => {
    void Promise.resolve().then(() => {
      setTickets(loadBookingTickets());
    });

    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ) {
      return;
    }

    let unsubscribe: (() => void) | undefined;
    void import("@/utils/supabase/client").then(({ createClient }) => {
      const supabase = createClient();
      const syncRole = async (authUser: User | null) => {
        setUser(authUser);
        if (!authUser) {
          setRole("CLIENT");
          return;
        }
        const { data: row } = await supabase
          .from("User")
          .select("role")
          .eq("id", authUser.id)
          .maybeSingle();
        setRole(resolveUserRole(authUser.app_metadata?.role, row?.role));
      };

      supabase.auth.getUser().then(({ data }) => {
        void syncRole(data.user ?? null);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        void syncRole(session?.user ?? null);
      });
      unsubscribe = () => subscription.unsubscribe();
    });

    return () => unsubscribe?.();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!email.trim() || password.length < 6) {
      setFeedback({
        type: "error",
        text:
          locale === "id"
            ? "Masukkan email yang valid dan kata sandi minimal 6 karakter."
            : "Please enter a valid email and a password with at least 6 characters.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const { createClient } = await import("@/utils/supabase/client");
      const supabase = createClient();

      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim() || email.split("@")[0],
              phone: phone.trim() || null,
            },
          },
        });

        if (error) {
          setFeedback({ type: "error", text: error.message });
          return;
        }

        if (data.session?.user) {
          setUser(data.session.user);
          const nextParam =
            typeof window !== "undefined"
              ? new URLSearchParams(window.location.search).get("next")
              : null;
          setFeedback({
            type: "success",
            text:
              locale === "id"
                ? "Akun berhasil dibuat dan langsung terhubung."
                : "Account created and signed in.",
          });
          router.push(getPostLoginPath("CLIENT", nextParam));
          router.refresh();
        } else {
          setFeedback({
            type: "success",
            text:
              locale === "id"
                ? "Pendaftaran berhasil. Periksa email Anda jika proyek memerlukan konfirmasi akun."
                : "Registration submitted. Check your inbox if email confirmation is enabled.",
          });
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          setFeedback({ type: "error", text: error.message });
          return;
        }

        const signedInUser = data.user ?? null;
        setUser(signedInUser);
        let resolvedRole: AppRole = "CLIENT";
        if (signedInUser) {
          const { data: row } = await supabase
            .from("User")
            .select("role")
            .eq("id", signedInUser.id)
            .maybeSingle();
          resolvedRole = resolveUserRole(signedInUser.app_metadata?.role, row?.role);
          setRole(resolvedRole);
        }
        const nextParam =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("next")
            : null;
        setFeedback({
          type: "success",
          text:
            locale === "id"
              ? "Berhasil masuk. Mengarahkan ke panel Anda..."
              : "Signed in. Redirecting to your panel...",
        });
        router.push(getPostLoginPath(resolvedRole, nextParam));
        router.refresh();
      }
    } catch {
      setFeedback({
        type: "error",
        text:
          locale === "id"
            ? "Koneksi ke layanan autentikasi sedang terganggu. Silakan coba lagi."
            : "Authentication service could not be reached. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    const { createClient } = await import("@/utils/supabase/client");
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setFeedback(null);
  };

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split("@")[0] ||
    "Klien";

  return (
    <section className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24">
      <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
            {dict.loginPage.eyebrow}
          </p>
          <SplitHeadline
            as="h1"
            text={dict.loginPage.heading}
            intro
            className="mt-4 max-w-[16ch] text-[clamp(2.25rem,1.45rem+3.2vw,3.75rem)] font-medium leading-[1.04] tracking-[-0.025em] text-ink"
          />
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted">
            {dict.loginPage.lead}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/book"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-6 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              <span>{dict.cta.bookSession}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link
              href="/packages"
              className="inline-flex h-11 items-center rounded-full border border-hairline px-5 text-sm font-medium text-ink transition-colors hover:border-ink/40"
            >
              {dict.cta.viewPackages}
            </Link>
          </div>
        </div>

        <div className="border border-hairline bg-elevated p-6 md:p-8 lg:col-span-7">
          {user ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-5">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-blush text-accent">
                    <UserCheck size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent">
                      {dict.loginPage.signedInHeading}
                    </p>
                    <h2 className="text-xl font-medium text-ink">{displayName}</h2>
                    <p className="font-mono text-xs text-muted">{user.email}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={role === "ADMIN" ? "/admin" : "/dashboard"}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-4 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover"
                  >
                    <span>
                      {role === "ADMIN"
                        ? locale === "id"
                          ? "Buka Panel Admin"
                          : "Open Admin Panel"
                        : locale === "id"
                          ? "Buka Panel User"
                          : "Open User Panel"}
                    </span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  {role === "ADMIN" ? (
                    <Link
                      href="/dashboard"
                      className="inline-flex h-10 items-center rounded-full border border-hairline px-4 text-xs font-medium text-ink transition-colors hover:border-ink"
                    >
                      {locale === "id" ? "Panel User" : "User Panel"}
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-hairline px-4 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                  >
                    <SignOut size={15} aria-hidden="true" />
                    <span>{dict.loginPage.signOut}</span>
                  </button>
                </div>
              </div>

              <div>
                <h3 className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                  {dict.loginPage.bookingsHeading}
                </h3>

                {tickets.length === 0 ? (
                  <p className="mt-3 border border-dashed border-hairline bg-surface/60 p-4 text-sm text-muted">
                    {dict.loginPage.noBookings}
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-hairline border border-hairline">
                    {tickets.map((ticket) => (
                      <li
                        key={ticket.code}
                        className="flex flex-wrap items-center justify-between gap-3 p-4"
                      >
                        <div>
                          <p className="font-mono text-sm font-medium text-ink">
                            {ticket.code}
                          </p>
                          <p className="mt-0.5 text-xs text-muted">
                            {ticket.eventDate} &middot; {ticket.startTime} WIB &middot;{" "}
                            {formatIdr(ticket.totalAmountIdr)}
                          </p>
                        </div>
                        <Link
                          href={`/book?code=${encodeURIComponent(ticket.code)}#track`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink/25 px-4 font-mono text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                        >
                          <Ticket size={14} aria-hidden="true" />
                          <span>{ticket.status}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <div>
              <div
                role="tablist"
                aria-label={dict.loginPage.eyebrow}
                className="inline-flex rounded-full border border-hairline bg-surface/60 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "signin"}
                  onClick={() => {
                    setMode("signin");
                    setFeedback(null);
                  }}
                  className={`h-9 rounded-full px-5 text-sm font-medium transition-colors ${
                    mode === "signin"
                      ? "bg-accent text-on-accent"
                      : "text-ink/80 hover:text-ink"
                  }`}
                >
                  {dict.loginPage.signInTab}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "register"}
                  onClick={() => {
                    setMode("register");
                    setFeedback(null);
                  }}
                  className={`h-9 rounded-full px-5 text-sm font-medium transition-colors ${
                    mode === "register"
                      ? "bg-accent text-on-accent"
                      : "text-ink/80 hover:text-ink"
                  }`}
                >
                  {dict.loginPage.registerTab}
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {mode === "register" ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="auth-full-name"
                        className="block font-mono text-xs uppercase tracking-[0.1em] text-muted"
                      >
                        {dict.loginPage.nameLabel}
                      </label>
                      <input
                        id="auth-full-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Nadia Putri"
                        className="mt-1.5 h-11 w-full rounded-xl border border-ink/25 bg-ground px-4 text-sm text-ink placeholder:text-muted/70"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="auth-phone"
                        className="block font-mono text-xs uppercase tracking-[0.1em] text-muted"
                      >
                        {dict.loginPage.phoneLabel}
                      </label>
                      <input
                        id="auth-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0858-8000-1993"
                        className="mt-1.5 h-11 w-full rounded-xl border border-ink/25 bg-ground px-4 text-sm text-ink placeholder:text-muted/70"
                      />
                    </div>
                  </div>
                ) : null}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block font-mono text-xs uppercase tracking-[0.1em] text-muted"
                  >
                    {dict.loginPage.emailLabel}
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="klien@example.com"
                    className="mt-1.5 h-11 w-full rounded-xl border border-ink/25 bg-ground px-4 text-sm text-ink placeholder:text-muted/70"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block font-mono text-xs uppercase tracking-[0.1em] text-muted"
                  >
                    {dict.loginPage.passwordLabel}
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="mt-1.5 h-11 w-full rounded-xl border border-ink/25 bg-ground px-4 text-sm text-ink placeholder:text-muted/70"
                  />
                </div>

                {feedback ? (
                  <p
                    role="status"
                    className={`border px-4 py-3 text-sm ${
                      feedback.type === "error"
                        ? "border-accent bg-accent/10 text-ink"
                        : "border-ink/25 bg-blush/60 text-ink"
                    }`}
                  >
                    {feedback.text}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-7 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-60"
                >
                  <span>
                    {submitting
                      ? locale === "id"
                        ? "Memproses..."
                        : "Processing..."
                      : mode === "signin"
                        ? dict.loginPage.submitSignIn
                        : dict.loginPage.submitRegister}
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
