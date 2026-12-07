"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { List, Moon, Sun, X } from "@phosphor-icons/react";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { useLocale } from "@/lib/i18n/context";

type NavItem = {
  href: string;
  label: string;
  strokePath: string;
};

const LEFT_NAV: NavItem[] = [
  {
    href: "/",
    label: "HOME",
    strokePath: "M2 7 C 20 2, 46 2, 68 6",
  },
  {
    href: "/lookbook",
    label: "GALLERY",
    strokePath: "M2 8 Q 22 2, 44 6 T 76 5 M12 10 Q 38 6, 62 9",
  },
  {
    href: "/book",
    label: "RESERVE",
    strokePath: "M2 6 C 22 9, 52 2, 76 6",
  },
];

const RIGHT_NAV: NavItem[] = [
  {
    href: "/about",
    label: "ARTIST",
    strokePath: "M2 6 Q 10 2, 18 6 T 34 6 T 50 6 T 66 6 T 76 5",
  },
  {
    href: "/packages",
    label: "STYLES",
    strokePath: "M3 7 C 20 10, 42 2, 74 6",
  },
  {
    href: "/login",
    label: "MY BOOKINGS",
    strokePath: "M2 8 Q 24 3, 50 7 T 78 5",
  },
];

function SonderNavLink({
  item,
  active,
}: {
  item: NavItem;
  active: boolean;
}) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`group relative inline-flex shrink-0 flex-col items-center py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors hover:text-ink ${
        active ? "font-semibold text-ink" : "font-medium text-ink/80"
      }`}
    >
      <span>{item.label}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 80 12"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-0.5 left-0 h-3 w-full overflow-visible text-accent"
      >
        <path
          d={item.strokePath}
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="sonder-nav-stroke"
        />
      </svg>
    </Link>
  );
}

export function CornerNav() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { locale, dict, toggleLocale } = useLocale();
  const [openPathname, setOpenPathname] = useState<string | null>(null);
  const mobileOpen = openPathname === pathname;
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenPathname(null);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const isCurrent = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 border-b border-hairline bg-ground/85 backdrop-blur-md transition-colors duration-200"
      style={{ zIndex: "var(--z-header)" }}
    >
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between px-5 md:px-10">
        {/* Symmetrical 3-left | centered italic Nicha | 3-right desktop bar */}
        <nav
          aria-label="Primary navigation"
          className="hidden w-full grid-cols-[1fr_auto_1fr] items-center lg:grid"
        >
          <div className="grid grid-cols-3 items-center justify-items-center gap-2">
            {LEFT_NAV.map((item) => (
              <SonderNavLink
                key={item.href}
                item={item}
                active={isCurrent(item.href)}
              />
            ))}
          </div>

          <Link
            href="/"
            aria-label="Nicha Home"
            aria-current={pathname === "/" ? "page" : undefined}
            className="shrink-0 px-8 py-1 font-serif text-[2rem] italic leading-none tracking-[-0.015em] text-accent transition-opacity hover:opacity-80 xl:px-12 xl:text-[2.2rem]"
          >
            Nicha
          </Link>

          <div className="grid grid-cols-3 items-center justify-items-center gap-2">
            {RIGHT_NAV.map((item) => (
              <SonderNavLink
                key={item.href}
                item={item}
                active={isCurrent(item.href)}
              />
            ))}
          </div>
        </nav>

        {/* Mobile left italic wordmark + right hamburger */}
        <Link
          href="/"
          aria-label="Nicha Home"
          aria-current={pathname === "/" ? "page" : undefined}
          className="shrink-0 py-1 font-serif text-[1.65rem] italic leading-none tracking-[-0.015em] text-accent lg:hidden"
        >
          Nicha
        </Link>

        <button
          ref={menuBtnRef}
          type="button"
          onClick={() => setOpenPathname(pathname)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={dict.nav.menu}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-hairline text-ink lg:hidden"
        >
          <List size={19} weight="regular" aria-hidden="true" />
        </button>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={dict.nav.menu}
          className="fixed inset-0 z-[75] flex min-h-dvh flex-col justify-between bg-ground p-6 lg:hidden"
        >
          <div className="flex items-center justify-between border-b border-hairline pb-4">
            <Link
              href="/"
              onClick={() => setOpenPathname(null)}
              className="font-serif text-3xl italic text-accent"
            >
              Nicha
            </Link>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => setOpenPathname(null)}
              aria-label={dict.nav.closeMenu}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-hairline text-ink"
            >
              <X size={20} weight="regular" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="my-auto flex flex-col gap-5 py-8">
            {[...LEFT_NAV, ...RIGHT_NAV].map((item) => {
              const active = isCurrent(item.href);
              return (
                <Link
                  key={item.href + item.label}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpenPathname(null)}
                  className={`font-serif text-3xl uppercase tracking-[0.04em] ${
                    active ? "italic text-accent" : "text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center justify-between border-t border-hairline pt-6">
            <span className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
              {locale === "id" ? "Bahasa & Tema" : "Language & Theme"}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLocale}
                className="h-10 rounded-full border border-hairline px-4 font-mono text-xs uppercase tracking-[0.08em]"
              >
                {locale.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-hairline px-4 text-xs font-medium"
              >
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                <span>{theme === "dark" ? "Light" : "Dark"}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
