"use client";

import { usePageTransition } from "@/components/transitions/context";

import { useEffect, useRef, useState, type ReactNode } from "react";
import "./panel.css";
import Image from "next/image";
import Link from "@/components/transitions/TransitionLink";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight, GlobeHemisphereWest, List, Moon, SignOut, Sun, X,
  type Icon,
} from "@phosphor-icons/react";
import type { UserProfile } from "@/lib/auth/session";
import { useLocale } from "@/lib/i18n/context";
import { useTheme } from "@/lib/theme/ThemeProvider";

export type PanelDestination = { href: string; id: string; en: string; icon: Icon };

type Props = {
  profile: UserProfile;
  panel: "admin" | "client";
  links: PanelDestination[];
  activeHref: string;
  children: ReactNode;
};

export function PanelShell({ profile, panel, links, activeHref, children }: Props) {
  const { locale, toggleLocale } = useLocale();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const { navigate } = usePageTransition();
  const drawer = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const id = locale === "id";
  const panelName = panel === "admin" ? (id ? "Panel Admin" : "Admin Panel") : (id ? "Panel Klien" : "Client Panel");
  const current = links.find(item => item.href === activeHref) ?? links[0];

  useEffect(() => {
    if (!open) return;
    drawer.current?.showModal();
    const close = () => drawer.current?.close();
    const desktop = window.matchMedia("(min-width: 64rem)");
    desktop.addEventListener("change", close);
    window.addEventListener("popstate", close);
    return () => {
      desktop.removeEventListener("change", close);
      window.removeEventListener("popstate", close);
    };
  }, [open]);

  async function signOut() {
    const { createClient } = await import("@/utils/supabase/client");
    await createClient().auth.signOut();
    await navigate("/login");
    router.refresh();
  }

  const sidebar = (mobile: boolean) => (
    <div className="panel-sidebar">
      <div className="panel-brand">
        <Image src="/images/ritual-kit.jpg" alt="" fill sizes="240px" className="object-cover" />
        <div className="panel-brand-type">
          <span className="block text-4xl font-medium tracking-[-0.07em]">Nicha</span>
          <span className="text-xs">{panelName}</span>
        </div>
        {mobile && <button type="button" autoFocus className="panel-close" aria-label={id ? "Tutup menu" : "Close menu"} onClick={() => drawer.current?.close()}><X size={20} /></button>}
      </div>
      <nav aria-label={panelName} className="grid gap-1 px-3 py-5">
        {links.map(({ href, icon: Icon, ...label }) => (
          <Link key={href} href={href} aria-current={href === activeHref ? "page" : undefined}
            className="panel-nav-link" onClick={() => drawer.current?.close()}>
            <Icon size={20} aria-hidden="true" />
            {label[locale]}
          </Link>
        ))}
      </nav>
      <div className="mt-auto space-y-3 px-4 pb-5">
        <div className="grid gap-1">
          {panel === "client" && profile.role === "ADMIN" && (
            <Link href="/admin" className="panel-utility">{id ? "Panel Admin" : "Admin Panel"}<ArrowUpRight size={16} /></Link>
          )}
          <Link href="/" data-testid="dashboard-back-landing" className="panel-utility">
            {id ? "Kembali ke situs" : "Back to site"}<ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="flex gap-2 border-y border-hairline py-3">
          <button type="button" className="panel-tool" onClick={toggleLocale} aria-label={id ? "Switch to English" : "Ganti ke Bahasa Indonesia"}>
            <GlobeHemisphereWest size={17} />{locale.toUpperCase()}
          </button>
          <button type="button" className="panel-tool" onClick={toggleTheme} aria-label={id ? "Ganti tema" : "Toggle theme"}>
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{profile.name}</p>
            <p className="truncate text-xs text-muted" title={profile.email}>{profile.email}</p>
          </div>
          <button type="button" className="panel-tool" title={id ? "Keluar" : "Sign Out"} aria-label={id ? "Keluar" : "Sign Out"} onClick={signOut}><SignOut size={18} /></button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="panel-workspace">
      <aside className="panel-desktop">{sidebar(false)}</aside>
      <header className="panel-mobile">
        <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls="panel-drawer"
          aria-label={id ? "Buka menu" : "Open menu"} className="panel-tool"
          onClick={() => setOpen(true)}><List size={22} /></button>
        <span className="text-sm font-medium">{current[locale]}</span>
        <span className="ml-auto text-lg font-medium tracking-[-0.06em] text-accent">Nicha</span>
      </header>
      <dialog id="panel-drawer" ref={drawer} className="panel-drawer" aria-label={panelName}
        onClose={() => setOpen(false)} onClick={event => { if (event.target === drawer.current) drawer.current.close(); }}>
        {open && sidebar(true)}
      </dialog>
      <main id="main" tabIndex={-1} className="panel-content">{children}</main>
    </div>
  );
}
