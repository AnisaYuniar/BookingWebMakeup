"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Plus } from "@phosphor-icons/react";
import { servicePackages, type PackageCategory } from "@/data/packages";
import { formatDuration, formatIdr } from "@/lib/format";
import { useLocale } from "@/lib/i18n/context";
import { useCart } from "@/lib/cart/cart-store";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

const CATEGORIES: Array<"ALL" | PackageCategory> = [
  "ALL",
  "BRIDAL",
  "GRADUATION",
  "EDITORIAL",
  "PARTY",
];

export function PackagesCatalogClient() {
  const { locale, dict } = useLocale();
  const { addPackage, summary, openDrawer } = useCart();
  const [selected, setSelected] = useState<"ALL" | PackageCategory>("ALL");

  const filtered = useMemo(
    () =>
      selected === "ALL"
        ? servicePackages
        : servicePackages.filter((pkg) => pkg.category === selected),
    [selected],
  );

  return (
    <section className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24">
      <div className="flex flex-col justify-between gap-8 border-b border-hairline pb-10 lg:flex-row lg:items-end">
        <div>
          <SplitHeadline
            as="h1"
            text={dict.packagesSection.heading}
            intro
            className="text-[clamp(2.5rem,1.5rem+3.8vw,4.5rem)] font-medium leading-[1.02] tracking-[-0.03em] text-ink"
          />
          <p className="mt-4 max-w-2xl text-base text-muted md:text-lg">
            {dict.packagesSection.lead}
          </p>
          <p className="mt-4 inline-block border border-hairline bg-blush/55 px-4 py-2 text-sm text-ink">
            {dict.packagesSection.singleDateNote}
          </p>
        </div>

        {summary.itemCount > 0 ? (
          <div className="flex items-center gap-4 border border-hairline bg-surface p-4">
            <div>
              <p className="font-mono text-xs text-muted tabular-nums">
                {summary.itemCount} paket &middot;{" "}
                {formatDuration(summary.totalBlockedMinutes, locale)}
              </p>
              <p className="font-mono text-base font-medium tabular-nums text-accent">
                {formatIdr(summary.totalPriceIdr)}
              </p>
            </div>
            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              <span>{dict.cta.openCart}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      <div
        role="group"
        aria-label="Filter kategori paket rias"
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

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        {filtered.map((pkg) => {
          const name = locale === "id" ? pkg.nameId : pkg.nameEn;
          const desc = locale === "id" ? pkg.descriptionId : pkg.descriptionEn;
          const includes = locale === "id" ? pkg.includesId : pkg.includesEn;

          return (
            <article
              key={pkg.id}
              className="flex flex-col overflow-hidden border border-hairline bg-elevated sm:flex-row"
            >
              <div className="relative aspect-[3/4] w-full shrink-0 bg-surface sm:w-48">
                <Image
                  src={pkg.imageUrl}
                  alt={name}
                  fill
                  sizes="(max-width: 640px) 100vw, 200px"
                  className="object-cover"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-xs uppercase tracking-[0.12em] text-accent">
                      {dict.categories[pkg.category]}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-muted">
                      {formatDuration(pkg.durationMinutes, locale)} + {pkg.bufferMinutes}m
                    </span>
                  </div>

                  <h2 className="mt-2 text-2xl font-medium tracking-[-0.015em] text-ink">
                    {name}
                  </h2>

                  <p className="mt-1 font-mono text-lg font-medium tabular-nums text-accent">
                    {formatIdr(pkg.priceIdr)}
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-muted">{desc}</p>

                  <ul className="mt-4 space-y-1.5 text-sm text-ink/90">
                    {includes.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-hairline pt-4">
                  <button
                    type="button"
                    onClick={() => addPackage(pkg.id, true)}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
                  >
                    <Plus size={15} aria-hidden="true" />
                    <span>{dict.cta.addToCart}</span>
                  </button>
                  <Link
                    href="/book"
                    className="text-xs font-medium text-muted transition-colors hover:text-ink"
                  >
                    {dict.cta.proceedBooking}
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
