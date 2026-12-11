"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Car,
  Check,
  HouseLine,
  Train,
} from "@phosphor-icons/react";
import { site } from "@/data/site";
import { useLocale } from "@/lib/i18n/context";

function KediriEditorialMap() {
  return (
    <div
      data-testid="find-me-map"
      aria-label="Peta editorial lokasi Studio Make Up by Nicha di Kedung Sentul RT 1 RW 4, Bujel, Mojoroto, Kota Kediri"
      className="relative h-full w-full overflow-hidden bg-blush/35 text-ink"
    >
      <svg
        viewBox="0 0 800 960"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label="Peta Jalan Bujel, Mojoroto, Kota Kediri"
        className="h-full w-full select-none"
      >
        {/* Subtle stylized Sungai Brantas river curve along eastern Kediri edge */}
        <path
          d="M 655 -20 C 640 160, 685 280, 660 440 C 638 585, 692 735, 650 980"
          fill="none"
          stroke="currentColor"
          strokeWidth="36"
          strokeOpacity="0.06"
          strokeLinecap="round"
        />

        {/* Fine neighborhood residential street grid (Bujel / Kedung Sentul / Mojoroto) */}
        <g stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.2" fill="none">
          <path d="M -20 120 L 260 190 L 420 140 L 660 210 L 820 170" />
          <path d="M -20 260 L 180 310 L 340 285 L 540 340 L 820 295" />
          <path d="M -20 430 L 210 400 L 385 450 L 580 410 L 820 460" />
          <path d="M -20 600 L 190 565 L 365 620 L 615 595 L 820 645" />
          <path d="M -20 770 L 230 740 L 430 800 L 640 760 L 820 825" />
          <path d="M 95 -20 L 140 240 L 115 540 L 165 980" />
          <path d="M 240 -20 L 215 290 L 265 630 L 210 980" />
          <path d="M 475 -20 L 495 270 L 455 590 L 515 980" />
          <path d="M 595 -20 L 560 320 L 600 660 L 555 980" />
          <path d="M 310 180 L 450 265 L 410 385" />
          <path d="M 140 480 L 320 535 L 470 495" />
          <path d="M 250 695 L 420 670 L 555 745" />
        </g>

        {/* Secondary collector avenues (Jl. Kawi, Jl. Penanggungan, Jl. Wachid Hasyim) */}
        <g stroke="currentColor" strokeOpacity="0.34" strokeWidth="2.1" fill="none">
          <path d="M -30 345 C 140 365, 285 335, 425 415 C 535 478, 635 450, 830 495" />
          <path d="M 155 -20 C 175 180, 290 250, 355 410 C 405 535, 360 720, 440 980" />
          <path d="M -20 690 C 180 650, 350 670, 520 615 C 625 582, 700 595, 830 570" />
        </g>

        {/* Primary arterial route & Kedung Sentul Bujel studio spine (matches Sonder's bold focal line) */}
        <g
          stroke="currentColor"
          strokeOpacity="0.78"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        >
          <path d="M 340 -20 C 335 150, 390 255, 345 415 C 310 540, 260 660, 145 980" />
          <path d="M 345 415 C 445 450, 560 445, 735 375" />
          <path d="M 345 415 C 245 445, 165 495, -20 520" />
        </g>

        {/* Small roundabouts & junction rings */}
        <circle
          cx="345"
          cy="415"
          r="9"
          fill="var(--faq-section-bg)"
          stroke="currentColor"
          strokeOpacity="0.72"
          strokeWidth="2.4"
        />
        <circle
          cx="525"
          cy="612"
          r="6"
          fill="var(--faq-section-bg)"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1.8"
        />

        {/* Minimalist Landmark Labels */}
        <g
          fill="currentColor"
          fillOpacity="0.6"
          fontFamily="var(--font-geist-mono), monospace"
          fontSize="11"
          letterSpacing="0.16em"
        >
          <text x="195" y="135">
            MOJOROTO
          </text>
          <text x="415" y="218">
            JL. PENANGGUNGAN
          </text>
          <text x="82" y="458">
            BUJEL
          </text>
          <text x="530" y="346">
            JEMBATAN BRAWIJAYA
          </text>
          <text x="435" y="654">
            ALUN-ALUN KEDIRI
          </text>
          <text
            x="685"
            y="525"
            transform="rotate(84 685 525)"
            fillOpacity="0.45"
          >
            SUNGAI BRANTAS
          </text>
        </g>

        {/* Focal Studio Pin: Make Up by Nicha (Kedung Sentul RT 1 RW 4, Bujel) */}
        <g transform="translate(324, 348)">
          <circle cx="0" cy="0" r="22" fill="var(--accent-primary)" fillOpacity="0.14" />
          <circle cx="0" cy="0" r="10" fill="var(--accent-primary)" />
          <circle cx="0" cy="0" r="4" fill="var(--on-accent)" />
          <text
            x="19"
            y="6"
            fill="currentColor"
            fontFamily="var(--font-newsreader), Georgia, serif"
            fontStyle="italic"
            fontSize="26"
            letterSpacing="-0.01em"
          >
            Nicha
          </text>
          <text
            x="19"
            y="24"
            fill="currentColor"
            fillOpacity="0.68"
            fontFamily="var(--font-geist-mono), monospace"
            fontSize="10"
            letterSpacing="0.12em"
          >
            KEDUNG SENTUL RT 1 / RW 4
          </text>
        </g>
      </svg>
    </div>
  );
}

export function FindMeClient() {
  const { dict } = useLocale();
  const [copied, setCopied] = useState(false);

  const pageCopy = dict.findMePage;
  const about = dict.aboutPage;

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(site.fullAddress);
    } catch {
      // Fallback when clipboard API is restricted
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  const directionsRows = [
    {
      id: "by-car",
      icon: Car,
      label: pageCopy.byCarLabel,
      body: pageCopy.byCarBody,
      pills: pageCopy.byCarPills,
    },
    {
      id: "by-train",
      icon: Train,
      label: pageCopy.byTrainLabel,
      body: pageCopy.byTrainBody,
      pills: pageCopy.byTrainPills,
    },
    {
      id: "home-service",
      icon: HouseLine,
      label: pageCopy.homeServiceLabel,
      body: pageCopy.homeServiceBody,
      pills: pageCopy.homeServicePills,
    },
  ] as const;

  const reachLinks = [
    {
      id: "whatsapp",
      label: about.whatsappLabel,
      value: site.whatsappDisplay,
      href: site.whatsappHref,
      external: true,
    },
    {
      id: "instagram",
      label: about.instagramLabel,
      value: site.instagramHandle,
      href: site.instagram,
      external: true,
    },
    {
      id: "email",
      label: about.emailLabel,
      value: site.email,
      href: `mailto:${site.email}`,
      external: false,
    },
  ] as const;

  return (
    <article
      style={{ backgroundColor: "var(--faq-section-bg)" }}
      className="relative w-full text-ink"
    >
      {/* SECTION 1: Sonder-style Split Editorial Map + Address & Directions (No Map/Shopfront Pill) */}
      <section
        aria-labelledby="find-me-heading"
        className="grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Left 50%: Sticky Editorial Vector Map */}
        <div className="h-[46dvh] min-h-[340px] border-b border-hairline lg:sticky lg:top-[var(--nav-height)] lg:col-span-6 lg:h-[calc(100dvh-var(--nav-height))] lg:border-b-0 lg:border-r">
          <KediriEditorialMap />
        </div>

        {/* Right 50%: Scrollable Studio Details & Directions */}
        <div className="px-[var(--gutter)] py-14 md:py-20 lg:col-span-6 lg:px-14 lg:py-24 xl:px-20">
          <div className="max-w-[620px]">
            <h1
              id="find-me-heading"
              className="font-serif text-[clamp(2.5rem,1.4rem+3.4vw,4.65rem)] font-normal uppercase leading-[0.95] tracking-[-0.025em] text-ink"
            >
              {pageCopy.heading}
            </h1>

            <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-muted md:text-[1.05rem]">
              {pageCopy.lead}
            </p>

            {/* Open status + Kediri address */}
            <div className="mt-10 border-t border-hairline pt-8">
              <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ink">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-accent"
                />
                <span>{pageCopy.openStatus}</span>
              </p>

              <address className="mt-4 font-serif text-[clamp(1.35rem,1.1rem+0.9vw,1.95rem)] font-normal not-italic leading-[1.32] tracking-[-0.015em] text-ink">
                {site.addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>

              {/* Action buttons: Get Directions + Copy Address */}
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <a
                  href={site.googleMapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-ink/25 bg-ground/70 px-5 font-mono text-xs uppercase tracking-[0.14em] text-ink transition-colors hover:border-accent hover:bg-accent hover:text-on-accent"
                >
                  <span>{pageCopy.getDirections}</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>

                <button
                  type="button"
                  data-copy-address
                  onClick={handleCopyAddress}
                  className="inline-flex h-11 items-center gap-2 px-2 font-mono text-xs uppercase tracking-[0.14em] text-ink transition-colors hover:text-accent"
                >
                  <span>
                    {copied ? pageCopy.copiedLabel : pageCopy.copyAddress}
                  </span>
                  {copied ? (
                    <Check size={15} aria-hidden="true" className="text-accent" />
                  ) : (
                    <ArrowRight size={15} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* How to Get Here rows */}
            <div className="mt-14 divide-y divide-hairline border-y border-hairline">
              {directionsRows.map((row) => {
                const Icon = row.icon;
                return (
                  <div
                    key={row.id}
                    className="grid grid-cols-1 gap-4 py-8 sm:grid-cols-[165px_1fr]"
                  >
                    <div className="flex flex-col gap-2">
                      <Icon
                        size={19}
                        weight="regular"
                        aria-hidden="true"
                        className="text-accent"
                      />
                      <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-ink">
                        {row.label}
                      </h2>
                    </div>

                    <div>
                      <p className="text-sm leading-relaxed text-muted md:text-[0.96rem]">
                        {row.body}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {row.pills.map((pill) => (
                          <span
                            key={pill}
                            className="inline-flex items-center gap-2 rounded-md border border-ink/20 bg-ground/45 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink"
                          >
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-accent"
                            />
                            <span>{pill}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Compact Studio Hours & Direct Line Strip */}
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs uppercase tracking-[0.12em] text-muted">
              <span>{pageCopy.hoursStrip}</span>
              <span>{site.whatsappDisplay}</span>
              <span>{site.email}</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: "Reach Me" Contact Section (Moved from Artist page) */}
      <section
        data-testid="find-me-reach"
        aria-labelledby="reach-me-heading"
        className="border-t border-hairline"
      >
        <div className="shell-editorial py-20 md:py-28 lg:py-36">
          <h2
            id="reach-me-heading"
            className="font-serif text-[clamp(3rem,1.4rem+6vw,6.8rem)] font-normal italic leading-[0.9] tracking-[-0.03em] text-accent"
          >
            {about.reachMeHeading}
          </h2>

          <ul className="mt-10 divide-y divide-hairline border-y border-hairline lg:ml-auto lg:mt-6 lg:w-[56%]">
            {reachLinks.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noopener noreferrer" : undefined}
                  className="group flex min-h-[76px] flex-wrap items-center justify-between gap-4 py-5 transition-colors duration-200 hover:text-accent sm:py-6"
                >
                  <span className="font-mono text-xs uppercase tracking-[0.18em] text-muted transition-colors group-hover:text-accent">
                    {item.label}
                  </span>

                  <span className="inline-flex items-center gap-3 font-serif text-[clamp(1.25rem,1rem+1vw,2rem)] font-normal tracking-[-0.015em] text-ink transition-colors group-hover:text-accent">
                    <span>{item.value}</span>
                    <ArrowUpRight
                      size={20}
                      aria-hidden="true"
                      className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </article>
  );
}
