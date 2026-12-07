"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { lookbookItems } from "@/data/lookbook";
import type { PackageCategory } from "@/data/packages";
import { formatDuration } from "@/lib/format";
import { useLocale } from "@/lib/i18n/context";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

const CATEGORIES: Array<"ALL" | PackageCategory> = [
  "ALL",
  "BRIDAL",
  "GRADUATION",
  "EDITORIAL",
  "PARTY",
];

export function LookbookCatalogClient() {
  const { locale, dict } = useLocale();
  const [selected, setSelected] = useState<"ALL" | PackageCategory>("ALL");

  const filtered = useMemo(
    () =>
      selected === "ALL"
        ? lookbookItems
        : lookbookItems.filter((item) => item.styleTag === selected),
    [selected],
  );

  return (
    <section className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24">
      <div className="border-b border-hairline pb-10">
        <SplitHeadline
          as="h1"
          text={dict.lookbookSection.heading}
          intro
          className="text-[clamp(2.5rem,1.5rem+3.8vw,4.5rem)] font-medium leading-[1.02] tracking-[-0.03em] text-ink"
        />
        <p className="mt-4 max-w-2xl text-base text-muted md:text-lg">
          {dict.lookbookSection.lead}
        </p>

        <div
          role="group"
          aria-label="Filter kategori lookbook"
          className="mt-8 flex flex-wrap gap-2.5"
        >
          {CATEGORIES.map((cat) => {
            const active = selected === cat;
            const label =
              cat === "ALL" ? dict.lookbookSection.allFilter : dict.categories[cat];
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(cat)}
                className={`h-10 rounded-full border px-5 text-sm font-medium transition-colors ${
                  active
                    ? "border-accent bg-accent text-on-accent"
                    : "border-hairline bg-surface/60 text-ink hover:border-ink/40"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-12 grid gap-x-10 gap-y-14 md:grid-cols-2">
        {filtered.map((look, index) => {
          const title = locale === "id" ? look.titleId : look.titleEn;
          const summary = locale === "id" ? look.summaryId : look.summaryEn;
          const alt = locale === "id" ? look.imageAltId : look.imageAltEn;
          const categoryLabel = dict.categories[look.styleTag];
          const num = String(look.sortOrder).padStart(2, "0");

          return (
            <article key={look.id} className={index % 2 === 1 ? "md:mt-12" : undefined}>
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
                    <h2 className="text-xl font-medium tracking-[-0.015em] text-ink transition-colors group-hover:text-accent">
                      {title}
                    </h2>
                  </div>
                  <span className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
                    {categoryLabel}
                  </span>
                </div>

                <div className="mt-2 flex items-baseline justify-between gap-6">
                  <p className="max-w-md text-sm text-muted">{summary}</p>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
                    {formatDuration(look.durationMinutes, locale)}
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
