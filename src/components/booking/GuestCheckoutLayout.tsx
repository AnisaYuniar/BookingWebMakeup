"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "@phosphor-icons/react";
import { useLocale } from "@/lib/i18n/context";
import { site } from "@/data/site";

export function GuestCheckoutLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { locale } = useLocale();
  const id = locale === "id";
  const step = pathname === "/book" ? 1 : pathname?.startsWith("/guest/payment") ? 2 : 3;
  const steps = id ? ["Pilih Jadwal", "Pembayaran", "Lacak Tiket"] : ["Schedule", "Payment", "Track Ticket"];

  return (
    <div className="min-h-dvh bg-ground text-ink">
      <header className="border-b border-hairline bg-elevated">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 md:px-8">
          <Link href="/" className="font-serif text-3xl italic tracking-tight text-accent" aria-label="Nicha Home">Nicha</Link>
          <span className="hidden font-mono text-[11px] uppercase tracking-[0.16em] text-muted sm:block">MAKE UP BY NICHA · KEDIRI</span>
          <Link href="/packages" className="inline-flex items-center gap-2 text-xs text-ink hover:text-accent"><ArrowLeft size={15} aria-hidden="true" />{id ? "Lihat paket" : "View packages"}</Link>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 pt-7 md:px-8 md:pt-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">{id ? "Reservasi tamu" : "Guest reservation"}</p>
        <ol className="mt-4 grid grid-cols-3 gap-2 border-b border-hairline pb-6" aria-label={id ? "Tahapan reservasi" : "Booking steps"}>
          {steps.map((label, index) => <li key={label} aria-current={index + 1 === step ? "step" : undefined} className={`flex items-center gap-2 text-[11px] sm:text-xs ${index + 1 === step ? "font-semibold text-accent" : "text-muted"}`}><span className={`grid size-6 shrink-0 place-items-center rounded-full border font-mono ${index + 1 === step ? "border-accent bg-accent text-on-accent" : "border-hairline"}`}>{index + 1}</span><span>{label}</span></li>)}
        </ol>
      </div>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl px-5 py-8 md:px-8 md:py-12">{children}</main>
      <footer className="mt-10 border-t border-hairline bg-elevated">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-xs text-muted md:px-8"><span>© {new Date().getFullYear()} Make Up by Nicha</span><a href={site.whatsappHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ink hover:text-accent">{id ? "Butuh bantuan? Hubungi Nicha" : "Need help? Contact Nicha"}<ArrowUpRight size={14} /></a></div>
      </footer>
    </div>
  );
}
