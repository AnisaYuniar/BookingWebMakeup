"use client";

import React, { useRef } from "react";
import Link from "@/components/transitions/TransitionLink";
import { ArrowUpRight, Ticket } from "@phosphor-icons/react";
import { site } from "@/data/site";
import { useLocale } from "@/lib/i18n/context";
import { FooterWordmark } from "./FooterWordmark";
import { useFooterMotion } from "./useFooterMotion";

export function FooterFinale() {
  const { locale, dict } = useLocale();
  const rootRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  useFooterMotion(rootRef, slotRef, stageRef, locale);
  const hours = locale === "id" ? site.hours.id : site.hours.en;
  const location = locale === "id" ? site.location.id : site.location.en;
  const links = [
    { href: "/lookbook", label: dict.footer.galleryLabel },
    { href: "/about", label: dict.footer.artistLabel },
    { href: "/packages", label: dict.nav.packages },
    { href: "/find-me", label: dict.footer.findMeLabel },
  ];

  return (
    <div ref={slotRef} data-testid="footer-reveal-slot" className="footer-reveal-slot">
      <div ref={stageRef} data-testid="footer-reveal-stage" className="footer-reveal-stage">
    <footer ref={rootRef} className="footer-finale relative overflow-hidden bg-ethos text-ethos-fg">
      <div data-footer-inner className="footer-inner shell-editorial">
        <div className="footer-columns">
          <nav data-footer-column aria-label={dict.footer.pagesLabel}>
            <p className="footer-label">({dict.footer.pagesLabel})</p>
            <ul className="footer-nav-list mt-4">
              {links.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="footer-page-link group inline-flex items-center gap-3 font-serif text-[clamp(40px,4vw,64px)] leading-[1.03] tracking-[-0.045em]">
                    <span>{label}</span>
                    <ArrowUpRight size={28} aria-hidden="true" className="shrink-0 -translate-x-2 opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div data-footer-column>
            <p className="footer-label">({dict.footer.servicesLabel})</p>
            <ul className="mt-4 space-y-1 font-mono text-xs uppercase leading-relaxed tracking-[0.04em]">
              {dict.artistSpotlight.specialties.map((specialty) => <li key={specialty}>{specialty}</li>)}
            </ul>
          </div>

          <div data-footer-column className="footer-contact min-w-0">
            <p className="footer-label">({dict.footer.contactLabel})</p>
            <dl className="mt-4 space-y-3">
              <div>
                <dt className="footer-label">{dict.footer.studioLabel}</dt>
                <dd className="mt-1 max-w-[32ch]">{location}</dd>
              </div>
              <div>
                <dt className="footer-label">{dict.footer.hoursLabel}</dt>
                <dd className="mt-1 max-w-[32ch]">{hours}</dd>
              </div>
            </dl>
            <ul className="mt-3 space-y-1">
              <li><a href={site.whatsappHref} target="_blank" rel="noopener noreferrer" className="footer-contact-link">WhatsApp {site.whatsappDisplay}</a></li>
              <li><a href={`mailto:${site.email}`} className="footer-contact-link break-words">{site.email}</a></li>
              <li><a href={site.instagram} target="_blank" rel="noopener noreferrer" className="footer-contact-link">{site.instagramHandle}</a></li>
            </ul>
          </div>
        </div>

        <FooterWordmark />

        <div data-footer-bottom className="footer-bottom">
          <p className="footer-copyright font-mono">©2026 {site.name}</p>
          <div className="footer-actions">
            <Link href="/book" className="footer-book-link inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-ethos-fg px-6 py-3 text-sm font-medium text-ethos transition-opacity hover:opacity-90">
              {dict.cta.bookSession}<ArrowUpRight size={18} aria-hidden="true" />
            </Link>
            <div className="flex flex-col gap-1.5 text-center">
              <p className="text-[11px] text-ethos-fg/80">{dict.footer.trackTicketLabel}</p>
              <Link href="/track" className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-ethos-fg/60 px-6 py-3 text-sm font-medium transition-colors hover:bg-ethos-fg hover:text-ethos">
                <Ticket size={18} aria-hidden="true" />{dict.nav.track}
              </Link>
            </div>
          </div>
          <p className="footer-colophon">{dict.footer.colophon}</p>
        </div>
      </div>
    </footer>
      </div>
    </div>
  );
}
