"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react";
import { site } from "@/data/site";
import { useLocale } from "@/lib/i18n/context";

export function FooterFinale() {
  const { locale, dict } = useLocale();
  const hours = locale === "id" ? site.hours.id : site.hours.en;
  const location = locale === "id" ? site.location.id : site.location.en;

  return (
    <footer className="border-t border-hairline bg-surface text-ink">
      <div className="shell-editorial py-16 md:py-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
              {dict.footer.eyebrow}
            </p>
            <h2 className="mt-4 max-w-[15ch] text-[clamp(2.15rem,1.4rem+3.4vw,4.75rem)] font-medium leading-[1.03] tracking-[-0.025em]">
              {dict.footer.heading}
            </h2>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/book"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-7 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
              >
                <span>{dict.cta.bookSession}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/book#track"
                className="inline-flex h-12 items-center rounded-full border border-ink/25 px-6 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                {dict.footer.trackTicketLabel} {dict.nav.track}
              </Link>
            </div>
          </div>

          <div className="grid gap-8 border-t border-hairline pt-8 sm:grid-cols-2 lg:col-span-5 lg:border-t-0 lg:pt-0">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
                {dict.footer.studioLabel}
              </p>
              <p className="mt-2 text-sm text-ink">{location}</p>
              <p className="mt-4 font-mono text-xs uppercase tracking-[0.12em] text-muted">
                {dict.footer.hoursLabel}
              </p>
              <p className="mt-2 text-sm text-ink">{hours}</p>
            </div>

            <div className="flex flex-col justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
                  Atelier
                </p>
                <ul className="mt-2 space-y-2 text-sm">
                  <li>
                    <Link href="/lookbook" className="nav-link-draw py-0.5">
                      {dict.nav.lookbook}
                    </Link>
                  </li>
                  <li>
                    <Link href="/packages" className="nav-link-draw py-0.5">
                      {dict.nav.packages}
                    </Link>
                  </li>
                  <li>
                    <Link href="/about" className="nav-link-draw py-0.5">
                      {dict.nav.about}
                    </Link>
                  </li>
                  <li>
                    <Link href="/find-me" className="nav-link-draw py-0.5">
                      Find Me
                    </Link>
                  </li>
                </ul>
              </div>
              <div className="space-y-1 text-xs text-muted">
                <p>
                  <a
                    href={site.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nav-link-draw text-ink"
                  >
                    WhatsApp {site.whatsappDisplay}
                  </a>
                </p>
                <p>
                  <a
                    href={`mailto:${site.email}`}
                    className="nav-link-draw text-ink"
                  >
                    {site.email}
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col justify-between gap-3 border-t border-hairline pt-6 text-xs text-muted sm:flex-row sm:items-center">
          <p>{dict.footer.colophon}</p>
          <p className="font-mono">
            @2026 {site.name}.{" "}
            <a
              href={site.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="nav-link-draw text-ink"
            >
              {site.instagramHandle}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
