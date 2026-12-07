"use client";

import React from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import { site } from "@/data/site";
import { useLocale } from "@/lib/i18n/context";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

const SilkPigmentCanvas = dynamic(
  () =>
    import("@/components/motion/SilkPigmentCanvas").then(
      (mod) => mod.SilkPigmentCanvas,
    ),
  { ssr: false },
);

export function SplitHero() {
  const { locale, dict } = useLocale();
  const fullHeadline = `${dict.hero.headlineLine1} ${dict.hero.headlineLine2}`;
  const heroAlt = locale === "id" ? site.hero.imageAltId : site.hero.imageAltEn;
  const studioHoursShort =
    locale === "id" ? "05:00 - 20:00 WIB (Slot Subuh)" : "05:00 - 20:00 WIB (Early Slots)";
  const studioLocationShort =
    locale === "id" ? "Kemang, Jakarta Selatan" : "Kemang, South Jakarta";

  return (
    <section className="relative flex min-h-[calc(100dvh-68px)] items-center border-b border-hairline">
      <SilkPigmentCanvas className="pointer-events-none absolute inset-0 z-0 opacity-90" />

      <div className="relative z-10 mx-auto grid w-full max-w-[1440px] gap-8 px-5 py-8 md:px-10 md:py-16 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="flex flex-col items-start lg:col-span-7">
          <p
            data-reveal="fade"
            data-intro=""
            className="font-mono text-xs uppercase tracking-[0.16em] text-accent"
          >
            {dict.hero.eyebrow}
          </p>

          <SplitHeadline
            as="h1"
            text={fullHeadline}
            intro
            delay={0.05}
            className="mt-5 max-w-[12ch] text-[clamp(2.85rem,1.4rem+5.2vw,5.75rem)] font-medium leading-[0.97] tracking-[-0.03em] text-ink"
          />

          <p
            data-reveal="up"
            data-intro=""
            data-delay="0.16"
            className="mt-6 max-w-xl text-base leading-relaxed text-muted md:text-lg"
          >
            {dict.hero.subtext}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/book"
              data-magnetic="0.22"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-7 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              <span>{dict.cta.bookSession}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <Link
              href="/lookbook"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-ink/25 bg-ground/70 px-6 text-sm font-medium text-ink backdrop-blur-xs transition-colors hover:border-ink"
            >
              <span>{dict.cta.exploreLookbook}</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <dl className="mt-7 grid w-full max-w-lg grid-cols-1 gap-3 border-t border-hairline pt-4 text-xs sm:grid-cols-2 md:mt-12 md:gap-4 md:pt-6">
            <div>
              <dt className="font-mono uppercase tracking-[0.1em] text-muted">
                {dict.footer.studioLabel}
              </dt>
              <dd className="mt-1 font-medium text-ink">{studioLocationShort}</dd>
            </div>
            <div>
              <dt className="font-mono uppercase tracking-[0.1em] text-muted">
                {dict.footer.hoursLabel}
              </dt>
              <dd className="mt-1 font-medium text-ink">{studioHoursShort}</dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-5">
          <figure
            data-reveal="scale"
            data-intro=""
            data-delay="0.12"
            className="mx-auto max-w-md lg:max-w-none"
          >
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-surface">
              <Image
                src={site.hero.imageSrc}
                alt={heroAlt}
                fill
                loading="eager"
                fetchPriority="high"
                data-critical=""
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
            </div>
            <figcaption className="mt-3 flex items-center justify-between border-t border-hairline pt-2.5 text-xs text-muted">
              <span className="font-serif italic text-sm text-ink">
                {dict.hero.portraitCaption}
              </span>
              <span className="font-mono tabular-nums">01 / ATELIER</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
