"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { useLocale } from "@/lib/i18n/context";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

export function TrackShellClient() {
  const { locale, dict } = useLocale();
  const [ticketCode, setTicketCode] = useState("");
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ticketCode.trim().toUpperCase();
    if (!trimmed) return;
    setSubmittedCode(trimmed);
  };

  return (
    <section className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24">
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
          Ticket Lookup
        </p>
        <SplitHeadline
          as="h1"
          text={dict.trackShell.heading}
          intro
          className="mt-4 text-[clamp(2.25rem,1.45rem+3.2vw,3.75rem)] font-medium leading-[1.04] tracking-[-0.025em] text-ink"
        />
        <p className="mt-4 text-base leading-relaxed text-muted">
          {dict.trackShell.lead}
        </p>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <label htmlFor="ticket-code-input" className="sr-only">
            {dict.trackShell.heading}
          </label>
          <input
            id="ticket-code-input"
            type="text"
            value={ticketCode}
            onChange={(e) => setTicketCode(e.target.value)}
            placeholder={dict.trackShell.ticketPlaceholder}
            className="h-12 flex-1 rounded-full border border-ink/25 bg-elevated px-5 font-mono text-sm uppercase tracking-[0.06em] text-ink placeholder:text-muted/70"
          />
          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-7 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
          >
            <MagnifyingGlass size={16} aria-hidden="true" />
            <span>{dict.trackShell.checkButton}</span>
          </button>
        </form>

        <div className="mt-6 border border-hairline bg-surface/75 p-5">
          <p className="text-sm text-ink">{dict.trackShell.phaseNotice}</p>
          {submittedCode ? (
            <p className="mt-3 font-mono text-xs text-accent">
              {locale === "id"
                ? `Tiket ${submittedCode} dicatat. Endpoint verifikasi status pembayaran aktif saat Track B dirilis.`
                : `Ticket ${submittedCode} noted. Live payment verification endpoints activate in Track B.`}
            </p>
          ) : null}
        </div>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link
            href="/book"
            className="inline-flex h-11 items-center rounded-full border border-ink/25 px-5 text-sm font-medium text-ink transition-colors hover:border-ink"
          >
            {dict.cta.bookSession}
          </Link>
          <Link
            href="/packages"
            className="inline-flex h-11 items-center rounded-full border border-hairline px-5 text-sm font-medium text-muted transition-colors hover:text-ink"
          >
            {dict.cta.viewPackages}
          </Link>
        </div>
      </div>
    </section>
  );
}
