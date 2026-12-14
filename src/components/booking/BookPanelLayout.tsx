"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "@/components/transitions/TransitionLink";
import { CalendarCheck, House, List, ShoppingBag, Ticket, UserCircle, X } from "@phosphor-icons/react";
import { useAuth } from "@/lib/auth/auth-context";
import { useLocale } from "@/lib/i18n/context";
import "@/components/layout/panel.css";

export function BookPanelLayout({ children }: { children: React.ReactNode }) {
  const { user, displayName, accountHref } = useAuth();
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const id = locale === "id";

  useEffect(() => {
    if (open) drawer.current?.showModal();
  }, [open]);

  const navigation = (mobile: boolean) => (
    <div className="flex h-full flex-col bg-ground p-5 text-ink">
      <div className="flex items-center justify-between border-b border-hairline pb-6">
        <Link href="/" className="font-serif text-3xl italic text-accent">Nicha</Link>
        {mobile && <button type="button" onClick={() => drawer.current?.close()} aria-label={id ? "Tutup menu" : "Close menu"}><X size={22} /></button>}
      </div>
      <nav aria-label={id ? "Navigasi Reservasi" : "Booking navigation"} className="grid gap-2 py-6">
        <Link href="/book" aria-current="page" onClick={() => drawer.current?.close()} className="panel-nav-link"><CalendarCheck size={19} />{id ? "Pilih Jadwal" : "Schedule"}</Link>
        <Link href="/packages" onClick={() => drawer.current?.close()} className="panel-nav-link"><ShoppingBag size={19} />{id ? "Paket Makeup" : "Packages"}</Link>
        <Link href="/track" onClick={() => drawer.current?.close()} className="panel-nav-link"><Ticket size={19} />{id ? "Lacak Tiket" : "Track Ticket"}</Link>
        <Link href={user ? accountHref : "/login?next=%2Fbook"} onClick={() => drawer.current?.close()} className="panel-nav-link"><UserCircle size={19} />{user ? (id ? "Panel Saya" : "My Panel") : (id ? "Masuk" : "Sign In")}</Link>
      </nav>
      <div className="mt-auto border-t border-hairline pt-5">
        <Link href="/" onClick={() => drawer.current?.close()} className="panel-utility"><House size={18} />{id ? "Kembali ke situs" : "Back to site"}</Link>
        <p className="mt-5 text-xs text-muted">{user ? displayName : (id ? "Reservasi sebagai tamu" : "Booking as guest")}</p>
      </div>
    </div>
  );

  return (
    <div className="panel-workspace">
      <aside className="panel-desktop">{navigation(false)}</aside>
      <header className="panel-mobile">
        <button type="button" onClick={() => setOpen(true)} aria-label={id ? "Buka menu" : "Open menu"}><List size={22} /></button>
        <span className="ml-4 text-sm font-medium">{id ? "Reservasi" : "Booking"}</span>
        <span className="ml-auto font-serif text-xl italic text-accent">Nicha</span>
      </header>
      <dialog ref={drawer} onClose={() => setOpen(false)} className="panel-drawer" aria-label={id ? "Navigasi Reservasi" : "Booking navigation"}>{open && navigation(true)}</dialog>
      <main id="main" tabIndex={-1} className="panel-content">{children}</main>
    </div>
  );
}
