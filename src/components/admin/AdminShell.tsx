"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowSquareOut,
  CalendarBlank,
  Images,
  Layout,
  Moon,
  Package,
  Receipt,
  SignOut,
  Sun,
} from "@phosphor-icons/react";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { useLocale } from "@/lib/i18n/context";
import type { UserProfile } from "@/lib/auth/session";

const ADMIN_LINKS = [
  { href: "/admin", labelId: "Ringkasan", labelEn: "Overview", icon: Layout },
  { href: "/admin/orders", labelId: "Verifikasi Order", labelEn: "Orders", icon: Receipt },
  { href: "/admin/schedule", labelId: "Jadwal & Blokir", labelEn: "Schedule", icon: CalendarBlank },
  { href: "/admin/packages", labelId: "Paket Layanan", labelEn: "Packages", icon: Package },
  { href: "/admin/lookbook", labelId: "Lookbook", labelEn: "Lookbook", icon: Images },
] as const;

export function AdminShell({
  profile,
  children,
}: {
  profile: UserProfile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { locale, toggleLocale } = useLocale();

  const handleSignOut = async () => {
    const { createClient } = await import("@/utils/supabase/client");
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-dvh bg-ground text-ink">
      <header className="sticky top-0 z-40 border-b border-hairline bg-elevated/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="font-serif text-2xl italic text-accent">
              Nicha
            </Link>
            <span className="border-l border-hairline pl-4 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
              Admin Console
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden font-mono text-xs text-muted sm:inline">
              {profile.name} ({profile.email})
            </span>
            <button
              type="button"
              onClick={toggleLocale}
              className="h-9 rounded-full border border-hairline px-3 font-mono text-[11px] uppercase tracking-[0.08em] hover:border-ink/40"
            >
              {locale.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-hairline hover:border-ink/40"
            >
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline px-3 text-xs font-medium hover:border-ink/40"
            >
              <span>Site</span>
              <ArrowSquareOut size={13} aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline px-3 text-xs font-medium hover:border-accent hover:text-accent"
            >
              <SignOut size={14} aria-hidden="true" />
              <span>{locale === "id" ? "Keluar" : "Sign Out"}</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Admin navigation"
          className="mx-auto flex max-w-[1440px] gap-1 overflow-x-auto border-t border-hairline px-4 py-2 md:px-8"
        >
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "bg-accent text-on-accent"
                    : "text-ink/80 hover:bg-surface hover:text-ink"
                }`}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{locale === "id" ? item.labelId : item.labelEn}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      <div className="mx-auto max-w-[1440px] px-4 py-8 md:px-8">{children}</div>
    </div>
  );
}
