"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { site } from "@/data/site";
import { useLocale } from "@/lib/i18n/context";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

export function AboutClient() {
  const { locale, dict } = useLocale();
  const studioAlt = locale === "id" ? site.about.imageAltId : site.about.imageAltEn;
  const location =
    locale === "id"
      ? "Atelier Kemang & Home Service Jabodetabek"
      : "Kemang Studio & Greater Jakarta Home Service";
  const hours =
    locale === "id"
      ? "05:00 - 20:00 WIB dengan reservasi"
      : "05:00 - 20:00 WIB by appointment";

  return (
    <article className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24">
      <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
            {dict.aboutPage.eyebrow}
          </p>
          <SplitHeadline
            as="h1"
            text={dict.aboutPage.heading}
            intro
            className="mt-4 max-w-[16ch] text-[clamp(2.35rem,1.45rem+3.5vw,4.25rem)] font-medium leading-[1.03] tracking-[-0.025em] text-ink"
          />
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted md:text-lg">
            {dict.aboutPage.intro}
          </p>
        </div>

        <div className="grid gap-6 border-t border-hairline pt-6 sm:grid-cols-2 lg:col-span-5">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
              {dict.aboutPage.studioHeading}
            </p>
            <p className="mt-2 text-sm text-ink">{location}</p>
          </div>
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
              {dict.aboutPage.hoursHeading}
            </p>
            <p className="mt-2 text-sm text-ink">{hours}</p>
          </div>
        </div>
      </div>

      <div
        data-reveal="scale"
        className="relative mt-12 aspect-[16/9] max-h-[560px] w-full overflow-hidden bg-surface"
      >
        <Image
          src={site.about.imageSrc}
          alt={studioAlt}
          fill
          loading="eager"
          fetchPriority="high"
          data-critical=""
          sizes="(max-width: 1024px) 100vw, 92vw"
          className="object-cover"
        />
      </div>

      <section className="mt-16 border-t border-hairline pt-12">
        <h2 className="text-[clamp(1.75rem,1.25rem+2vw,2.75rem)] font-medium tracking-[-0.02em] text-ink">
          {dict.aboutPage.hygieneHeading}
        </h2>

        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {site.about.hygieneItems.map((item, idx) => {
            const title = locale === "id" ? item.titleId : item.titleEn;
            const body = locale === "id" ? item.bodyId : item.bodyEn;
            return (
              <div
                key={item.titleEn}
                data-reveal="up"
                data-delay={idx > 0 ? String(idx * 0.08) : undefined}
                className="border border-hairline bg-elevated p-6"
              >
                <span className="font-mono text-xs tabular-nums text-accent">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 text-lg font-medium text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex flex-wrap gap-4">
          <Link
            href="/packages"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-7 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
          >
            <span>{dict.cta.viewPackages}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link
            href="/lookbook"
            className="inline-flex h-12 items-center rounded-full border border-ink/25 px-6 text-sm font-medium text-ink transition-colors hover:border-ink"
          >
            {dict.cta.exploreLookbook}
          </Link>
        </div>
      </section>
    </article>
  );
}
