"use client";

import React, { useActionState, useEffect, useRef, useState } from "react";
import Link from "@/components/transitions/TransitionLink";
import { useRouter } from "next/navigation";
import { ArrowRight } from "@phosphor-icons/react";
import { useLocale } from "@/lib/i18n/context";
import { signInAction } from "@/app/actions/auth";
import { getPostLoginPath } from "@/lib/auth/roles";
import { usePageTransition } from "@/components/transitions/context";

type AuthMode = "signin" | "register";

export function LoginClient({
  nextPath = null,
  authUnavailable = false,
}: {
  nextPath?: string | null;
  authUnavailable?: boolean;
}) {
  const router = useRouter();
  const { navigate, beginLogin, cancelLogin } = usePageTransition();
  const { locale, dict } = useLocale();
  const [signInState, signInDispatch, signInPending] = useActionState(signInAction, { error: null });
  const attemptedState = useRef(signInState);
  useEffect(() => {
    if (!signInPending && signInState.error && signInState !== attemptedState.current) void cancelLogin();
  }, [signInPending, signInState, cancelLogin]);

  const [mode, setMode] = useState<AuthMode>("signin");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const isRegister = mode === "register";

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFeedback(null);
  };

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
    let redirecting = false;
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
          const nextParam =
            typeof window !== "undefined"
              ? new URLSearchParams(window.location.search).get("next")
              : null;
          setFeedback({
            type: "success",
            text:
              locale === "id"
                ? "Akun berhasil dibuat. Mengarahkan ke panel Anda..."
                : "Account created. Redirecting to your panel...",
          });
          redirecting = true;
          await navigate(getPostLoginPath("CLIENT", nextParam), { replace: true, intent: "welcome" });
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
      if (!redirecting) {
        setSubmitting(false);
      }
    }
  };

  const signInError = signInState.error;
  const signInMessages = {
    credentials: { id: "Email atau kata sandi tidak sesuai.", en: "Email or password is incorrect." },
    invalid: { id: "Masukkan email valid dan kata sandi minimal 6 karakter.", en: "Enter a valid email and a password of at least 6 characters." },
    unavailable: { id: "Layanan autentikasi sedang terganggu. Silakan coba lagi.", en: "Authentication is unavailable. Please try again." },
  };
  const errorText = signInMessages[signInError ?? "unavailable"][locale];
  const busy = submitting || signInPending;

  return (
    <section
      aria-label={dict.loginPage.eyebrow}
      className="relative flex min-h-[calc(100dvh-var(--nav-height))] items-center justify-center overflow-hidden bg-[var(--faq-section-bg)] px-4 py-10 sm:px-6 md:px-10 md:py-14"
    >
      {/* Subtle editorial ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-1/4 h-96 w-96 rounded-full bg-blush/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-1/4 h-96 w-96 rounded-full bg-accent/[0.08] blur-3xl"
      />

      <div
        data-testid="login-sliding-card"
        data-auth-mode={mode}
        className="relative w-full max-w-[980px] overflow-hidden rounded-[26px] border border-hairline bg-elevated shadow-[0_28px_80px_rgba(27,22,21,0.12)] md:min-h-[600px]"
      >
        {/* Mobile sculpted Velvet Crimson header band */}
        <div className="relative overflow-hidden bg-ethos px-6 py-7 text-center text-ethos-fg md:hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 h-40 w-40 rounded-full bg-ethos-fg/[0.08] ring-1 ring-ethos-fg/[0.12]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-12 h-44 w-44 rounded-full bg-ethos-fg/[0.07] ring-1 ring-ethos-fg/[0.1]"
          />
          <p className="relative font-serif text-xl italic tracking-wide text-ethos-fg/95">
            Nicha
          </p>
          <p className="relative mt-2 font-serif text-2xl font-medium tracking-[-0.015em] text-ethos-fg">
            {isRegister
              ? dict.loginPage.welcomeTitle
              : dict.loginPage.helloTitle}
          </p>
          <p className="relative mx-auto mt-2 max-w-[34ch] text-xs leading-relaxed text-ethos-fg/90">
            {isRegister
              ? dict.loginPage.welcomeBody
              : dict.loginPage.helloBody}
          </p>
        </div>

        <div className="relative flex flex-col md:min-h-[600px] md:flex-row">
          {/* Sliding Form Panel (Left in Sign In, slides Right in Register) */}
          <div
            className={`relative z-10 flex w-full flex-col justify-center bg-elevated px-6 py-8 transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] motion-reduce:transition-none sm:px-10 md:w-1/2 md:px-12 md:py-12 ${
              isRegister ? "md:translate-x-full" : "md:translate-x-0"
            }`}
          >
            {/* Mobile-only mode switcher */}
            <div className="mb-6 flex justify-center md:hidden">
              <div
                role="tablist"
                aria-label={dict.loginPage.eyebrow}
                className="inline-flex rounded-full border border-hairline bg-surface/70 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isRegister}
                  onClick={() => switchMode("signin")}
                  className={`h-9 rounded-full px-5 text-xs font-medium transition-colors ${
                    !isRegister
                      ? "bg-accent text-on-accent"
                      : "text-ink/80 hover:text-ink"
                  }`}
                >
                  {dict.loginPage.signInTab}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isRegister}
                  onClick={() => switchMode("register")}
                  className={`h-9 rounded-full px-5 text-xs font-medium transition-colors ${
                    isRegister
                      ? "bg-accent text-on-accent"
                      : "text-ink/80 hover:text-ink"
                  }`}
                >
                  {dict.loginPage.registerTab}
                </button>
              </div>
            </div>

            <div className="text-center md:text-left">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                {dict.loginPage.eyebrow}
              </p>
              <h1 className="mt-2 font-serif text-[clamp(2rem,1.45rem+1.6vw,2.65rem)] font-medium leading-[1.08] tracking-[-0.02em] text-ink">
                {isRegister
                  ? dict.loginPage.registerHeading
                  : dict.loginPage.signInHeading}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {isRegister
                  ? dict.loginPage.registerSubtitle
                  : dict.loginPage.signInSubtitle}
              </p>
            </div>

            <form action={isRegister ? undefined : signInDispatch} onSubmit={isRegister ? handleSubmit : () => { attemptedState.current = signInState; beginLogin(); }} className="mt-6 space-y-4">
              <input type="hidden" name="next" value={nextPath ?? ""} />
              {(authUnavailable || (!isRegister && signInError)) && (
                <div role="status" className="rounded-xl border border-accent bg-accent/10 px-4 py-3 text-sm">
                  <p>{errorText}</p>
                  {authUnavailable && <button type="button" onClick={() => router.refresh()} className="mt-2 underline">{locale === "id" ? "Coba lagi" : "Try again"}</button>}
                </div>
              )}
              {isRegister ? (
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="auth-full-name"
                      className="block font-mono text-[11px] uppercase tracking-[0.1em] text-muted"
                    >
                      {dict.loginPage.nameLabel}
                    </label>
                    <input
                      id="auth-full-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nadia Putri"
                      className="mt-1.5 h-11 w-full rounded-xl border border-ink/20 bg-ground px-4 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-phone"
                      className="block font-mono text-[11px] uppercase tracking-[0.1em] text-muted"
                    >
                      {dict.loginPage.phoneLabel}
                    </label>
                    <input
                      id="auth-phone"
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0858-8000-1993"
                      className="mt-1.5 h-11 w-full rounded-xl border border-ink/20 bg-ground px-4 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block font-mono text-[11px] uppercase tracking-[0.1em] text-muted"
                >
                  {dict.loginPage.emailLabel}
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="klien@example.com"
                  className="mt-1.5 h-11 w-full rounded-xl border border-ink/20 bg-ground px-4 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block font-mono text-[11px] uppercase tracking-[0.1em] text-muted"
                >
                  {dict.loginPage.passwordLabel}
                </label>
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    locale === "id"
                      ? "Minimal 6 karakter"
                      : "At least 6 characters"
                  }
                  className="mt-1.5 h-11 w-full rounded-xl border border-ink/20 bg-ground px-4 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
              </div>

              {feedback ? (
                <p
                  role="status"
                  className={`rounded-xl border px-4 py-3 text-sm ${
                    feedback.type === "error"
                      ? "border-accent bg-accent/10 text-ink"
                      : "border-ink/25 bg-blush/60 text-ink"
                  }`}
                >
                  {feedback.text}
                </p>
              ) : null}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-7 font-mono text-xs font-medium uppercase tracking-[0.14em] text-on-accent transition-all hover:bg-accent-hover disabled:opacity-60"
                >
                  <span>
                    {busy
                      ? locale === "id"
                        ? "Memproses..."
                        : "Processing..."
                      : isRegister
                        ? dict.loginPage.submitRegister
                        : dict.loginPage.submitSignIn}
                  </span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-hairline pt-4 text-xs text-muted">
              <Link
                href="/"
                className="transition-colors hover:text-ink"
              >
                {locale === "id" ? "Kembali ke Beranda" : "Back to Home"}
              </Link>
              <Link
                href="/packages"
                className="transition-colors hover:text-ink"
              >
                {dict.cta.viewPackages}
              </Link>
            </div>
          </div>

          {/* Desktop Sliding Velvet Crimson Overlay Panel (Right in Sign In, slides Left in Register) */}
          <div
            className={`hidden md:absolute md:inset-y-0 md:left-0 md:z-20 md:flex md:w-1/2 md:flex-col md:items-center md:justify-center md:overflow-hidden bg-ethos px-10 py-12 text-center text-ethos-fg transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] motion-reduce:transition-none ${
              isRegister ? "translate-x-0" : "translate-x-full"
            }`}
          >
            {/* Sculpted embossed translucent circles (faithful to reference video) */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-ethos-fg/[0.08] ring-1 ring-ethos-fg/[0.12] transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] motion-reduce:transition-none ${
                isRegister
                  ? "-translate-x-10 translate-y-4"
                  : "translate-x-0 translate-y-0"
              }`}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -bottom-28 -left-24 h-80 w-80 rounded-full bg-ethos-fg/[0.07] ring-1 ring-ethos-fg/[0.1] transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] motion-reduce:transition-none ${
                isRegister
                  ? "translate-x-12 -translate-y-4"
                  : "translate-x-0 translate-y-0"
              }`}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute top-1/2 left-8 h-28 w-28 -translate-y-1/2 rounded-full bg-ethos-fg/[0.05] transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] motion-reduce:transition-none ${
                isRegister ? "translate-x-24" : "translate-x-0"
              }`}
            />

            <div className="relative z-10 flex max-w-[32ch] flex-col items-center">
              <p className="font-serif text-2xl italic tracking-wide text-ethos-fg/95">
                Nicha
              </p>

              <h2 className="mt-5 font-serif text-[clamp(2rem,1.4rem+1.6vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.02em] text-ethos-fg">
                {isRegister
                  ? dict.loginPage.welcomeTitle
                  : dict.loginPage.helloTitle}
              </h2>

              <p className="mt-4 text-sm leading-relaxed text-ethos-fg/90">
                {isRegister
                  ? dict.loginPage.welcomeBody
                  : dict.loginPage.helloBody}
              </p>

              <div
                role="tablist"
                aria-label={dict.loginPage.eyebrow}
                className="mt-8"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={false}
                  data-testid="login-overlay-toggle"
                  onClick={() =>
                    switchMode(isRegister ? "signin" : "register")
                  }
                  className="inline-flex h-11 min-w-[180px] items-center justify-center rounded-full border border-ethos-fg/80 bg-transparent px-8 font-mono text-xs font-medium uppercase tracking-[0.14em] text-ethos-fg transition-all duration-300 hover:bg-ethos-fg hover:text-ethos"
                >
                  {isRegister
                    ? dict.loginPage.signInTab
                    : dict.loginPage.registerTab}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
