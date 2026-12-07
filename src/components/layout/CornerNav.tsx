"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Handbag, List, Moon, Sun, X } from "@phosphor-icons/react";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { useLocale } from "@/lib/i18n/context";
import { useCart } from "@/lib/cart/cart-store";

export function CornerNav() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { locale, dict, toggleLocale } = useLocale();
  const { summary, openDrawer } = useCart();
  const [openPathname, setOpenPathname] = useState<string | null>(null);
  const mobileOpen = openPathname === pathname;
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  const navLinks = [
    { href: "/lookbook", label: dict.nav.lookbook },
    { href: "/packages", label: dict.nav.packages },
    { href: "/about", label: dict.nav.about },
    { href: "/track", label: dict.nav.track },
  ];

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
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 border-b border-hairline bg-ground/90 backdrop-blur-md transition-colors duration-200"
      style={{ zIndex: "var(--z-header)" }}
    >
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-4 px-5 md:px-10">
        <Link
          href="/"
          aria-current={pathname === "/" ? "page" : undefined}
          className="group inline-flex shrink-0 items-baseline gap-2 py-2 text-ink"
        >
          <span className="font-serif text-[1.25rem] italic leading-none tracking-[-0.01em] text-accent">
            Nicha
          </span>
          <span className="hidden text-sm font-medium tracking-[0.06em] uppercase sm:inline">
            Atelier
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 lg:flex"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isCurrent(link.href) ? "page" : undefined}
              className="nav-link-draw shrink-0 whitespace-nowrap py-1 text-sm font-medium tracking-[0.01em] text-ink/85 transition-colors hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleLocale}
            title={
              locale === "id"
                ? "Switch language to English"
                : "Ubah bahasa ke Indonesia"
            }
            className="hidden h-9 min-w-[44px] items-center justify-center rounded-full border border-hairline px-3 font-mono text-xs uppercase tracking-[0.08em] text-ink transition-colors hover:border-ink/40 sm:inline-flex"
          >
            <span className={locale === "id" ? "font-semibold text-accent" : "text-muted"}>
              ID
            </span>
            <span className="mx-1 text-muted" aria-hidden="true">
              /
            </span>
            <span className={locale === "en" ? "font-semibold text-accent" : "text-muted"}>
              EN
            </span>
            <span className="sr-only">
              {locale === "id"
                ? " Switch language to English"
                : " Ubah bahasa ke Indonesia"}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={theme === "dark"}
            aria-label={
              theme === "dark"
                ? dict.nav.switchThemeToLight
                : dict.nav.switchThemeToDark
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-hairline text-ink transition-colors hover:border-ink/40"
          >
            {theme === "dark" ? (
              <Sun size={18} weight="regular" aria-hidden="true" />
            ) : (
              <Moon size={18} weight="regular" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={openDrawer}
            title={dict.cta.openCart}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-hairline px-3.5 text-sm font-medium text-ink transition-colors hover:border-ink/40"
          >
            <Handbag size={17} weight="regular" aria-hidden="true" />
            <span className="hidden sm:inline">{dict.nav.cart}</span>
            <span className="sr-only"> {dict.cta.openCart}</span>
            <span
              data-testid="cart-badge"
              className="tabular-nums inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blush px-1.5 font-mono text-[11px] font-medium text-accent"
            >
              {summary.itemCount}
            </span>
          </button>

          <Link
            href="/book"
            data-magnetic="0.2"
            className="hidden h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-accent px-5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover md:inline-flex"
          >
            {dict.cta.bookSession}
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
              className="font-serif text-2xl italic text-accent"
            >
              {dict.brand.name}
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
            <Link
              href="/"
              onClick={() => setOpenPathname(null)}
              className="text-3xl font-medium tracking-[-0.02em] text-ink"
            >
              {dict.nav.home}
            </Link>
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpenPathname(null)}
                className="text-3xl font-medium tracking-[-0.02em] text-ink"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex flex-col gap-4 border-t border-hairline pt-6">
            <div className="flex items-center justify-between">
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
            <Link
              href="/book"
              onClick={() => setOpenPathname(null)}
              className="inline-flex h-12 items-center justify-center rounded-full bg-accent text-sm font-medium text-on-accent"
            >
              {dict.cta.bookSession}
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
