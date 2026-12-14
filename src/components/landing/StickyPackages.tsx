"use client";

import React from "react";
import Link from "@/components/transitions/TransitionLink";
import { ArrowUpRight, Plus } from "@phosphor-icons/react";
import { servicePackages } from "@/data/packages";
import { formatDuration, formatIdr } from "@/lib/format";
import { useLocale } from "@/lib/i18n/context";
import { useCart } from "@/lib/cart/cart-store";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

export function StickyPackages() {
  const { locale, dict } = useLocale();
  const { addPackage } = useCart();
  const mainPackages = servicePackages.filter((pkg) => !pkg.isAddOn);
  const addOnPackages = servicePackages.filter((pkg) => pkg.isAddOn);

  return (
    <section className="border-t border-hairline bg-surface/65">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-12 lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
          <SplitHeadline
            as="h2"
            text={dict.packagesSection.heading}
            className="text-[clamp(2rem,1.3rem+2.8vw,3.5rem)] font-medium leading-[1.06] tracking-[-0.025em] text-ink"
          />

          <p className="mt-4 max-w-md text-base leading-relaxed text-muted">
            {dict.packagesSection.lead}
          </p>

          <p className="mt-6 border border-hairline bg-blush/60 px-4 py-3 text-sm text-ink">
            {dict.packagesSection.singleDateNote}
          </p>

          <div className="mt-7">
            <Link
              href="/packages"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-ink/25 px-5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              <span>{dict.cta.viewPackages}</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="divide-y divide-hairline border-y border-hairline">
            {mainPackages.map((pkg) => {
              const name = locale === "id" ? pkg.nameId : pkg.nameEn;
              const desc = locale === "id" ? pkg.descriptionId : pkg.descriptionEn;
              const includes = locale === "id" ? pkg.includesId : pkg.includesEn;
              const categoryLabel = dict.categories[pkg.category];

              return (
                <article
                  key={pkg.id}
                  data-reveal="up"
                  className="py-8 first:pt-2"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <span className="font-mono text-xs uppercase tracking-[0.12em] text-accent">
                      {categoryLabel}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-muted">
                      {dict.packagesSection.durationLabel}:{" "}
                      {formatDuration(pkg.durationMinutes, locale)} +{" "}
                      {pkg.bufferMinutes}m {dict.packagesSection.bufferLabel}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-baseline">
                    <h3 className="text-2xl font-medium tracking-[-0.015em] text-ink">
                      {name}
                    </h3>
                    <p className="font-mono text-xl font-medium tabular-nums text-ink">
                      {formatIdr(pkg.priceIdr)}
                    </p>
                  </div>

                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
                    {desc}
                  </p>

                  <ul className="mt-4 grid gap-1.5 text-sm text-ink/90 sm:grid-cols-2">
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

                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={() => addPackage(pkg.id, true)}
                      className="inline-flex h-10 items-center gap-2 rounded-full border border-ink/25 bg-ground px-5 text-sm font-medium text-ink transition-colors hover:border-accent hover:bg-accent hover:text-on-accent"
                    >
                      <Plus size={15} aria-hidden="true" />
                      <span>{dict.cta.addToCart}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {addOnPackages.length > 0 ? (
            <div className="mt-10 border border-hairline bg-ground/70 p-6">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
                {dict.categories.ADD_ON}
              </p>
              <div className="mt-4 divide-y divide-hairline">
                {addOnPackages.map((addon) => {
                  const name = locale === "id" ? addon.nameId : addon.nameEn;
                  const desc = locale === "id" ? addon.descriptionId : addon.descriptionEn;
                  return (
                    <div
                      key={addon.id}
                      className="flex flex-col justify-between gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-baseline gap-3">
                          <h3 className="text-lg font-medium text-ink">{name}</h3>
                          <span className="font-mono text-sm font-medium tabular-nums text-accent">
                            {formatIdr(addon.priceIdr)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-muted">{desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addPackage(addon.id, true)}
                        className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-ink/25 bg-surface px-4 text-xs font-medium text-ink transition-colors hover:border-accent hover:bg-accent hover:text-on-accent"
                      >
                        <Plus size={14} aria-hidden="true" />
                        <span>{dict.cta.addToCart}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
