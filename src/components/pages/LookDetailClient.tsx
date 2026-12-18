"use client";

import React from "react";
import Image from "next/image";
import Link from "@/components/transitions/TransitionLink";
import { ArrowLeft, ArrowRight, Plus } from "@phosphor-icons/react";
import type { LookbookItemData } from "@/data/lookbook";
import type { ServicePackageData } from "@/data/packages";
import { formatDuration, formatIdr } from "@/lib/format";
import { BOOKING_SLOT_MINUTES } from "@/lib/booking/constants";
import { useLocale } from "@/lib/i18n/context";
import { useCart } from "@/lib/cart/cart-store";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

type LookDetailClientProps = {
  look: LookbookItemData;
  pairedPackage: ServicePackageData;
  nextLook: LookbookItemData;
};

export function LookDetailClient({
  look,
  pairedPackage,
  nextLook,
}: LookDetailClientProps) {
  const { locale, dict } = useLocale();
  const { addPackage } = useCart();

  const title = locale === "id" ? look.titleId : look.titleEn;
  const summary = locale === "id" ? look.summaryId : look.summaryEn;
  const pigmentNotes = locale === "id" ? look.pigmentNotesId : look.pigmentNotesEn;
  const prepNotes = locale === "id" ? look.prepNotesId : look.prepNotesEn;
  const alt = locale === "id" ? look.imageAltId : look.imageAltEn;

  const pkgName = locale === "id" ? pairedPackage.nameId : pairedPackage.nameEn;
  const pkgDesc =
    locale === "id" ? pairedPackage.descriptionId : pairedPackage.descriptionEn;
  const nextTitle = locale === "id" ? nextLook.titleId : nextLook.titleEn;

  return (
    <article className="shell-editorial py-12 md:py-20">
      <Link
        href="/lookbook"
        className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        <span>{dict.lookDetail.backToLookbook}</span>
      </Link>

      <div className="mt-8 grid gap-12 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-6">
          <div
            data-reveal="scale"
            data-intro=""
            className="relative aspect-[3/4] w-full overflow-hidden bg-surface"
          >
            <Image
              src={look.imageUrl}
              alt={alt}
              fill
              loading="eager"
              fetchPriority="high"
              data-critical=""
              sizes="(max-width: 1024px) 100vw, 48vw"
              className="object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col gap-8 lg:col-span-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
              {dict.categories[look.styleTag]} &middot;{" "}
              {String(look.sortOrder).padStart(2, "0")}
            </p>
            <SplitHeadline
              as="h1"
              text={title}
              intro
              className="mt-3 text-[clamp(2.25rem,1.4rem+3.4vw,4.5rem)] font-medium leading-[1.04] tracking-[-0.025em] text-ink"
            />
            <p className="mt-4 text-base leading-relaxed text-muted md:text-lg">
              {summary}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-4 border-y border-hairline py-5">
            <div>
              <dt className="font-mono text-xs uppercase tracking-[0.1em] text-muted">
                {dict.lookDetail.durationMeta}
              </dt>
              <dd className="mt-1 font-mono text-base font-medium tabular-nums text-ink">
                {formatDuration(BOOKING_SLOT_MINUTES, locale)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs uppercase tracking-[0.1em] text-muted">
                {dict.lookDetail.recommendedPackage}
              </dt>
              <dd className="mt-1 text-base font-medium text-ink">{pkgName}</dd>
            </div>
          </dl>

          <div className="grid gap-6 sm:grid-cols-2">
            <section>
              <h2 className="text-base font-medium text-ink">
                {dict.lookDetail.studioNotesHeading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {pigmentNotes}
              </p>
            </section>
            <section>
              <h2 className="text-base font-medium text-ink">
                {dict.lookDetail.skinPrepHeading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {prepNotes}
              </p>
            </section>
          </div>

          <div className="border border-hairline bg-surface/75 p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent">
                  {dict.lookDetail.recommendedPackage}
                </p>
                <h2 className="mt-1 text-xl font-medium text-ink">{pkgName}</h2>
              </div>
              <p className="font-mono text-xl font-medium tabular-nums text-ink">
                {formatIdr(pairedPackage.priceIdr)}
              </p>
            </div>
            <p className="mt-3 text-sm text-muted">{pkgDesc}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => addPackage(pairedPackage.id, true)}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-6 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
              >
                <Plus size={16} aria-hidden="true" />
                <span>{dict.cta.addToCart}</span>
              </button>
              <Link
                href="/packages"
                className="inline-flex h-11 items-center rounded-full border border-ink/25 px-5 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                {dict.cta.viewPackages}
              </Link>
            </div>
          </div>

          <div className="border-t border-hairline pt-6">
            <Link
              href={`/lookbook/${nextLook.slug}`}
              className="group flex items-center justify-between gap-4 py-2"
            >
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
                  {dict.cta.nextLook}
                </p>
                <p className="mt-1 text-lg font-medium text-ink transition-colors group-hover:text-accent">
                  {nextTitle}
                </p>
              </div>
              <ArrowRight
                size={20}
                className="text-muted transition-transform group-hover:translate-x-1 group-hover:text-accent"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
