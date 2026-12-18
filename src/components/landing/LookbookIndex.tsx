"use client";

import React from "react";
import Image from "next/image";
import Link from "@/components/transitions/TransitionLink";
import { ArrowUpRight } from "@phosphor-icons/react";
import { lookbookItems } from "@/data/lookbook";
import { formatDuration } from "@/lib/format";
import { BOOKING_SLOT_MINUTES } from "@/lib/booking/constants";
import { useLocale } from "@/lib/i18n/context";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

export function LookbookIndex() {
  const { locale, dict } = useLocale();

  return (
    <section className="mx-auto max-w-[1440px] px-5 py-20 md:px-10 md:py-28">
      <div className="flex flex-col justify-between gap-6 border-b border-hairline pb-10 md:flex-row md:items-end">
        <div>
          <SplitHeadline
            as="h2"
            text={dict.lookbookSection.heading}
            className="text-[clamp(2rem,1.3rem+2.8vw,3.5rem)] font-medium leading-[1.06] tracking-[-0.025em] text-ink"
          />
          <p className="mt-3 max-w-xl text-base text-muted">
            {dict.lookbookSection.lead}
          </p>
        </div>

        <Link
          href="/lookbook"
          className="inline-flex h-11 shrink-0 items-center gap-2 self-start rounded-full border border-ink/25 px-5 text-sm font-medium text-ink transition-colors hover:border-ink md:self-auto"
        >
          <span>{dict.cta.exploreLookbook}</span>
          <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-12 grid gap-x-10 gap-y-14 md:grid-cols-2">
        {lookbookItems.map((look, index) => {
          const title = locale === "id" ? look.titleId : look.titleEn;
          const summary = locale === "id" ? look.summaryId : look.summaryEn;
          const alt = locale === "id" ? look.imageAltId : look.imageAltEn;
          const categoryLabel = dict.categories[look.styleTag];
          const num = String(index + 1).padStart(2, "0");

          return (
            <article
              key={look.id}
              data-reveal="up"
              data-delay={index % 2 === 1 ? "0.1" : undefined}
              className={index % 2 === 1 ? "md:mt-16" : undefined}
            >
              <Link
                href={`/lookbook/${look.slug}`}
                data-cursor={dict.lookbookSection.hoverLabel}
                className="group block"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-surface">
                  <Image
                    src={look.imageUrl}
                    alt={alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 45vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-hairline pt-3">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs tabular-nums text-accent">
                      {num}
                    </span>
                    <h3 className="text-xl font-medium tracking-[-0.015em] text-ink transition-colors group-hover:text-accent">
                      {title}
                    </h3>
                  </div>

                  <span className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
                    {categoryLabel}
                  </span>
                </div>

                <div className="mt-2 flex items-baseline justify-between gap-6">
                  <p className="max-w-md text-sm text-muted">{summary}</p>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
                    {formatDuration(BOOKING_SLOT_MINUTES, locale)}
                  </span>
                </div>
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
