"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "@/components/transitions/TransitionLink";
import {
  CaretLeft,
  CaretRight,
  List,
  Moon,
  SignOut,
  Sun,
  Translate,
  X,
} from "@phosphor-icons/react";
import { useLocale } from "@/lib/i18n/context";
import { useTheme } from "@/lib/theme/ThemeProvider";

export type PanelNavItem = {
  id: string;
  label: string;
  href: string;
  icon: React.ReactNode;
  active: boolean;
  badge?: number;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
};

export type PanelPrimaryAction = {
  href: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  badge?: number;
  testId?: string;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
};

export type PanelSecondaryLink = {
  href: string;
  label: string;
  icon: React.ReactNode;
  testId?: string;
};

export type PanelSideNavShellProps = {
  brandHref: string;
  consoleLabel: string;
  navAriaLabel: string;
  mobileTitle: string;
  profile: {
    name: string;
    email: string;
    role: string;
  };
  items: PanelNavItem[];
  primaryAction?: PanelPrimaryAction;
  secondaryLinks?: PanelSecondaryLink[];
  onSignOut: () => void;
  children: React.ReactNode;
};

const SIDEBAR_STORAGE_KEY = "nicha-panel-sidebar-expanded";
const sidebarListeners = new Set<() => void>();

function notifySidebarListeners() {
  for (const listener of sidebarListeners) {
    listener();
  }
}

function readSidebarExpanded(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function subscribeSidebarExpanded(callback: () => void): () => void {
  sidebarListeners.add(callback);
  if (typeof window === "undefined") {
    return () => sidebarListeners.delete(callback);
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === SIDEBAR_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    sidebarListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function writeSidebarExpanded(next: boolean) {
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "true" : "false");
  } catch {
    // Ignore storage failures in restricted browsers
  }
  notifySidebarListeners();
}

function RailTooltip({
  label,
  sublabel,
}: {
  label: string;
  sublabel?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className="invisible pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-50 -translate-y-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-left text-xs font-medium text-ground opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:visible group-focus-visible:translate-x-0.5 group-focus-visible:opacity-100"
    >
      <span className="block leading-tight">{label}</span>
      {sublabel ? (
        <span className="mt-0.5 block font-mono text-[10px] opacity-80">
          {sublabel}
        </span>
      ) : null}
    </span>
  );
}

export function PanelSideNavShell({
  brandHref,
  consoleLabel,
  navAriaLabel,
  mobileTitle,
  profile,
  items,
  primaryAction,
  secondaryLinks = [],
  onSignOut,
  children,
}: PanelSideNavShellProps) {
  const { locale, toggleLocale } = useLocale();
  const { theme, toggleTheme } = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const expanded = useSyncExternalStore(
    subscribeSidebarExpanded,
    readSidebarExpanded,
    () => false,
  );

  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (drawerOpen) {
      wasOpenRef.current = true;
      closeButtonRef.current?.focus();

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          setDrawerOpen(false);
        }
      };
      document.addEventListener("keydown", onKeyDown);
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.removeEventListener("keydown", onKeyDown);
        document.body.style.overflow = prevOverflow;
      };
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      menuButtonRef.current?.focus();
    }
  }, [drawerOpen]);

  const initials =
    profile.name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "N";

  const localeLabel =
    locale === "id" ? "Switch to English" : "Ganti ke Bahasa Indonesia";
  const themeTooltip =
    theme === "dark"
      ? locale === "id"
        ? "Mode Terang"
        : "Light Mode"
      : locale === "id"
        ? "Mode Gelap"
        : "Dark Mode";
  const signOutLabel = locale === "id" ? "Keluar" : "Sign Out";
  const toggleSidebarLabel = expanded
    ? locale === "id"
      ? "Perkecil sidebar"
      : "Collapse sidebar"
    : locale === "id"
      ? "Perbesar sidebar"
      : "Expand sidebar";

  const renderDesktopExpanded = () => (
    <div className="flex h-full flex-col justify-between overflow-y-auto px-4 py-5">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 border-b border-hairline px-2 pb-4">
          <Link
            href={brandHref}
            className="font-serif text-[1.75rem] leading-none italic text-accent transition-opacity hover:opacity-80"
          >
            Nicha
          </Link>
          <span className="truncate border-l border-hairline pl-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            {consoleLabel}
          </span>
        </div>

        {/* Profile Identity Card */}
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-hairline bg-surface/70 px-3 py-2.5">
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blush font-serif text-sm font-medium text-accent"
          >
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink">
              {profile.name}
            </p>
            <p className="truncate font-mono text-[10px] text-muted">
              {profile.email}
            </p>
          </div>
        </div>

        {/* Primary CTA */}
        {primaryAction ? (
          <div className="mt-4">
            <Link
              href={primaryAction.href}
              data-testid={primaryAction.testId}
              aria-current={primaryAction.active ? "page" : undefined}
              onClick={(event) => primaryAction.onClick?.(event)}
              className={`inline-flex h-10 w-full items-center justify-between gap-2 rounded-xl px-3.5 text-xs font-medium transition-colors ${
                primaryAction.active
                  ? "bg-accent text-on-accent shadow-[0_6px_18px_rgba(125,24,42,0.2)]"
                  : "bg-ethos text-ethos-fg hover:bg-accent hover:text-on-accent"
              }`}
            >
              <span className="inline-flex min-w-0 items-center gap-2.5">
                <span className="shrink-0" aria-hidden="true">
                  {primaryAction.icon}
                </span>
                <span className="truncate">{primaryAction.label}</span>
              </span>
              {typeof primaryAction.badge === "number" &&
              primaryAction.badge > 0 ? (
                <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-elevated px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-accent">
                  {primaryAction.badge}
                </span>
              ) : null}
            </Link>
          </div>
        ) : null}

        {/* Full Labeled Navigation */}
        <nav aria-label={navAriaLabel} className="mt-4 space-y-1">
          {items.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              onClick={(event) => item.onClick?.(event)}
              className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-[13px] font-medium transition-colors ${
                item.active
                  ? "bg-accent text-on-accent shadow-[0_6px_18px_rgba(125,24,42,0.18)]"
                  : "text-ink/80 hover:bg-surface hover:text-ink"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === "number" && item.badge > 0 ? (
                <span
                  className={`inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                    item.active
                      ? "bg-elevated text-accent"
                      : "bg-blush text-accent"
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
            </Link>
          ))}
        </nav>
      </div>

      {/* Bottom Dock */}
      <div className="mt-6 space-y-2 border-t border-hairline pt-4">
        {secondaryLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            data-testid={link.testId}
            className="flex items-center gap-2.5 rounded-xl border border-hairline bg-ground/70 px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
          >
            <span className="shrink-0" aria-hidden="true">
              {link.icon}
            </span>
            <span className="truncate">{link.label}</span>
          </Link>
        ))}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={
              locale === "id"
                ? "ID - Switch to English"
                : "EN - Ganti ke Bahasa Indonesia"
            }
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-hairline bg-ground px-2.5 font-mono text-[11px] uppercase tracking-[0.08em] text-ink transition-colors hover:border-ink/40"
          >
            <Translate size={14} aria-hidden="true" />
            <span>{locale.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title={themeTooltip}
            className="inline-flex h-9 items-center justify-center rounded-xl border border-hairline bg-ground px-2.5 text-ink transition-colors hover:border-ink/40"
          >
            {theme === "dark" ? (
              <Sun size={15} aria-hidden="true" />
            ) : (
              <Moon size={15} aria-hidden="true" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-hairline px-3.5 text-xs font-medium text-ink transition-colors hover:border-accent hover:bg-accent/5 hover:text-accent"
        >
          <SignOut size={15} aria-hidden="true" />
          <span>{signOutLabel}</span>
        </button>
      </div>
    </div>
  );

  const renderDesktopRail = () => (
    <div className="flex h-full flex-col items-center justify-between py-4">
      <div className="flex flex-col items-center gap-2">
        {/* Compact Brand Monogram */}
        <Link
          href={brandHref}
          aria-label={`Nicha - ${consoleLabel}`}
          className="group relative inline-flex h-11 w-11 items-center justify-center rounded-xl font-serif text-[1.75rem] leading-none italic text-accent transition-colors hover:bg-surface"
        >
          <span aria-hidden="true">N</span>
          <RailTooltip label="Nicha" sublabel={consoleLabel} />
        </Link>

        {/* Compact Profile Avatar with Tooltip */}
        <div
          role="img"
          aria-label={`${profile.name} (${profile.email})`}
          className="group relative flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-blush font-serif text-xs font-semibold text-accent"
        >
          <span aria-hidden="true">{initials}</span>
          <RailTooltip label={profile.name} sublabel={profile.email} />
        </div>

        <div className="my-1 h-px w-8 bg-hairline" aria-hidden="true" />

        {/* Primary CTA Icon (e.g., Book / Package Catalog in User Panel) */}
        {primaryAction ? (
          <Link
            href={primaryAction.href}
            data-testid={primaryAction.testId}
            aria-current={primaryAction.active ? "page" : undefined}
            onClick={(event) => primaryAction.onClick?.(event)}
            className={`group relative inline-flex h-11 w-11 items-center justify-center rounded-xl transition-all ${
              primaryAction.active
                ? "bg-accent text-on-accent shadow-[0_6px_18px_rgba(125,24,42,0.22)] ring-2 ring-accent/25"
                : "bg-ethos text-ethos-fg shadow-[0_4px_12px_rgba(92,17,30,0.16)] hover:bg-accent hover:text-on-accent"
            }`}
          >
            <span aria-hidden="true">{primaryAction.icon}</span>
            <span className="sr-only">{primaryAction.label}</span>
            {typeof primaryAction.badge === "number" &&
            primaryAction.badge > 0 ? (
              <span className="absolute -top-1 -right-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-elevated bg-blush px-1 font-mono text-[10px] font-bold leading-none tabular-nums text-accent">
                {primaryAction.badge}
              </span>
            ) : null}
            <RailTooltip label={primaryAction.label} />
          </Link>
        ) : null}

        {/* Icon-Only Primary Navigation */}
        <nav
          aria-label={navAriaLabel}
          className="mt-1 flex flex-col items-center gap-1.5"
        >
          {items.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              onClick={(event) => item.onClick?.(event)}
              className={`group relative inline-flex h-11 w-11 items-center justify-center rounded-xl transition-all ${
                item.active
                  ? "bg-accent text-on-accent shadow-[0_6px_18px_rgba(125,24,42,0.18)]"
                  : "text-ink/80 hover:bg-surface hover:text-ink"
              }`}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span className="sr-only">{item.label}</span>
              {typeof item.badge === "number" && item.badge > 0 ? (
                <span
                  className={`absolute -top-1 -right-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-elevated px-1 font-mono text-[10px] font-bold leading-none tabular-nums ${
                    item.active
                      ? "bg-elevated text-accent"
                      : "bg-blush text-accent"
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
              <RailTooltip label={item.label} />
            </Link>
          ))}
        </nav>
      </div>

      {/* Bottom Utility Icon Dock */}
      <div className="flex flex-col items-center gap-1.5 border-t border-hairline pt-3">
        {secondaryLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            data-testid={link.testId}
            aria-label={link.label}
            className="group relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-ground/70 text-ink transition-colors hover:border-accent hover:text-accent"
          >
            <span aria-hidden="true">{link.icon}</span>
            <RailTooltip label={link.label} />
          </Link>
        ))}

        <button
          type="button"
          onClick={toggleLocale}
          aria-label={localeLabel}
          className="group relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-ground text-ink transition-colors hover:border-ink/40"
        >
          <Translate size={18} aria-hidden="true" />
          <RailTooltip
            label={localeLabel}
            sublabel={locale === "id" ? "Aktif: ID" : "Active: EN"}
          />
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="group relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-ground text-ink transition-colors hover:border-ink/40"
        >
          {theme === "dark" ? (
            <Sun size={18} aria-hidden="true" />
          ) : (
            <Moon size={18} aria-hidden="true" />
          )}
          <RailTooltip label={themeTooltip} />
        </button>

        <button
          type="button"
          onClick={onSignOut}
          aria-label={signOutLabel}
          className="group relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline text-ink transition-colors hover:border-accent hover:bg-accent/5 hover:text-accent"
        >
          <SignOut size={18} aria-hidden="true" />
          <RailTooltip label={signOutLabel} />
        </button>
      </div>
    </div>
  );

  const renderMobileDrawerBody = () => (
    <div className="flex h-full flex-col justify-between overflow-y-auto px-4 py-5">
      <div>
        {/* Brand & Close */}
        <div className="flex items-center justify-between gap-2 border-b border-hairline px-2 pb-5">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={brandHref}
              onClick={() => setDrawerOpen(false)}
              className="font-serif text-[1.75rem] leading-none italic text-accent"
            >
              Nicha
            </Link>
            <span className="truncate border-l border-hairline pl-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              {consoleLabel}
            </span>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label={locale === "id" ? "Tutup menu" : "Close menu"}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline bg-ground text-ink transition-colors hover:border-accent hover:text-accent"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Profile Identity */}
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-hairline bg-surface/70 px-3 py-2.5">
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blush font-serif text-sm font-medium text-accent"
          >
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink">
              {profile.name}
            </p>
            <p className="truncate font-mono text-[10px] text-muted">
              {profile.email}
            </p>
          </div>
        </div>

        {/* Primary Action */}
        {primaryAction ? (
          <div className="mt-4">
            <Link
              href={primaryAction.href}
              aria-current={primaryAction.active ? "page" : undefined}
              onClick={(event) => {
                primaryAction.onClick?.(event);
                setDrawerOpen(false);
              }}
              className="inline-flex h-10 w-full items-center justify-between gap-2 rounded-full bg-accent px-4 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true">{primaryAction.icon}</span>
                <span>{primaryAction.label}</span>
              </span>
              {typeof primaryAction.badge === "number" &&
              primaryAction.badge > 0 ? (
                <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-on-accent/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-on-accent">
                  {primaryAction.badge}
                </span>
              ) : null}
            </Link>
          </div>
        ) : null}

        {/* Mobile Labeled Navigation */}
        <nav aria-label={navAriaLabel} className="mt-5 space-y-1">
          {items.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              onClick={(event) => {
                item.onClick?.(event);
                setDrawerOpen(false);
              }}
              className={`flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                item.active
                  ? "bg-accent text-on-accent"
                  : "text-ink/80 hover:bg-surface hover:text-ink"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === "number" && item.badge > 0 ? (
                <span
                  className={`inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                    item.active
                      ? "bg-on-accent/20 text-on-accent"
                      : "bg-blush text-accent"
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
            </Link>
          ))}
        </nav>
      </div>

      {/* Bottom Dock */}
      <div className="mt-6 space-y-2 border-t border-hairline pt-4">
        {secondaryLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setDrawerOpen(false)}
            className="flex items-center gap-2.5 rounded-xl border border-hairline bg-ground/70 px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
          >
            <span className="shrink-0" aria-hidden="true">
              {link.icon}
            </span>
            <span className="truncate">{link.label}</span>
          </Link>
        ))}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={
              locale === "id"
                ? "ID - Switch to English"
                : "EN - Ganti ke Bahasa Indonesia"
            }
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-hairline bg-ground px-2.5 font-mono text-[11px] uppercase tracking-[0.08em] text-ink"
          >
            <Translate size={14} aria-hidden="true" />
            <span>{locale.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex h-9 items-center justify-center rounded-xl border border-hairline bg-ground px-2.5 text-ink"
          >
            {theme === "dark" ? (
              <Sun size={15} aria-hidden="true" />
            ) : (
              <Moon size={15} aria-hidden="true" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setDrawerOpen(false);
            onSignOut();
          }}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-hairline px-3.5 text-xs font-medium text-ink transition-colors hover:border-accent hover:bg-accent/5 hover:text-accent"
        >
          <SignOut size={15} aria-hidden="true" />
          <span>{signOutLabel}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-ground text-ink lg:flex">
      {/* Desktop Collapsible Sticky Sidebar (80px icon-only <-> 264px expanded) */}
      <aside
        data-sidebar-expanded={expanded ? "true" : "false"}
        className={`relative hidden lg:sticky lg:top-0 lg:z-30 lg:flex lg:h-dvh lg:shrink-0 lg:flex-col border-r border-hairline bg-elevated transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          expanded ? "lg:w-[264px]" : "lg:w-[80px]"
        }`}
      >
        <button
          type="button"
          data-testid="panel-sidebar-toggle"
          onClick={() => writeSidebarExpanded(!expanded)}
          aria-label={toggleSidebarLabel}
          aria-expanded={expanded}
          title={toggleSidebarLabel}
          className="absolute -right-3.5 top-6 z-40 inline-flex h-7 w-7 items-center justify-center rounded-full border border-hairline bg-elevated text-ink shadow-sm transition-colors hover:border-accent hover:text-accent"
        >
          {expanded ? (
            <CaretLeft size={14} weight="bold" aria-hidden="true" />
          ) : (
            <CaretRight size={14} weight="bold" aria-hidden="true" />
          )}
        </button>

        {expanded ? renderDesktopExpanded() : renderDesktopRail()}
      </aside>

      {/* Mobile & Tablet Top Bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-hairline bg-elevated/95 px-4 backdrop-blur-md lg:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label={locale === "id" ? "Buka menu" : "Open menu"}
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline bg-ground text-ink transition-colors hover:border-accent hover:text-accent"
          >
            <List size={18} aria-hidden="true" />
          </button>
          <Link
            href={brandHref}
            className="font-serif text-xl italic text-accent"
          >
            Nicha
          </Link>
          <span className="truncate border-l border-hairline pl-3 font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
            {mobileTitle}
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline bg-ground text-ink"
        >
          {theme === "dark" ? (
            <Sun size={15} aria-hidden="true" />
          ) : (
            <Moon size={15} aria-hidden="true" />
          )}
        </button>
      </header>

      {/* Mobile Slide-In Drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={navAriaLabel}
            className="fixed inset-y-0 left-0 z-10 flex w-[min(86vw,304px)] flex-col border-r border-hairline bg-elevated shadow-2xl"
          >
            {renderMobileDrawerBody()}
          </div>
        </div>
      ) : null}

      {/* Main Content Workspace */}
      <div className="min-w-0 flex-1 bg-ground">
        <div className="mx-auto w-full max-w-[1480px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          {children}
        </div>
      </div>
    </div>
  );
}
