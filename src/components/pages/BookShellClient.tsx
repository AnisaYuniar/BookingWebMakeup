"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, CalendarCheck, Minus, Plus, Trash } from "@phosphor-icons/react";
import { servicePackages } from "@/data/packages";
import { formatDuration, formatIdr } from "@/lib/format";
import { useLocale } from "@/lib/i18n/context";
import { useCart } from "@/lib/cart/cart-store";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

export function BookShellClient() {
  const { locale, dict } = useLocale();
  const { items, summary, updateQuantity, removePackage } = useCart();
  const packageMap = new Map(servicePackages.map((pkg) => [pkg.id, pkg]));

  return (
    <section className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-accent">
            <CalendarCheck size={15} aria-hidden="true" />
            <span>Track B Ready</span>
          </p>
          <SplitHeadline
            as="h1"
            text={dict.bookShell.heading}
            intro
            className="mt-4 max-w-[16ch] text-[clamp(2.25rem,1.45rem+3.2vw,3.75rem)] font-medium leading-[1.04] tracking-[-0.025em] text-ink"
          />
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
            {dict.bookShell.lead}
          </p>
          <p className="mt-6 border border-hairline bg-blush/55 px-4 py-3 text-sm text-ink">
            {dict.bookShell.phaseNotice}
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/packages"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-ink/25 px-5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>{dict.cta.viewPackages}</span>
            </Link>
            <Link
              href="/track"
              className="inline-flex h-11 items-center rounded-full border border-hairline px-5 text-sm font-medium text-muted transition-colors hover:text-ink"
            >
              {dict.nav.track}
            </Link>
          </div>
        </div>

        <div className="border border-hairline bg-elevated p-6 md:p-8 lg:col-span-6">
          <h2 className="text-xl font-medium text-ink">
            {dict.bookShell.cartSummaryHeading}
          </h2>

          {items.length === 0 ? (
            <div className="mt-6 border border-dashed border-hairline bg-surface/50 p-6">
              <p className="text-sm font-medium text-ink">{dict.cart.emptyTitle}</p>
              <p className="mt-2 text-sm text-muted">{dict.bookShell.noItemsBody}</p>
              <Link
                href="/packages"
                className="mt-5 inline-flex h-10 items-center rounded-full bg-accent px-5 text-sm font-medium text-on-accent"
              >
                {dict.cta.viewPackages}
              </Link>
            </div>
          ) : (
            <div className="mt-6">
              <ul className="divide-y divide-hairline">
                {items.map((item) => {
                  const pkg = packageMap.get(item.packageId);
                  if (!pkg) return null;
                  const name = locale === "id" ? pkg.nameId : pkg.nameEn;
                  return (
                    <li
                      key={item.packageId}
                      className="flex flex-wrap items-center justify-between gap-4 py-4"
                    >
                      <div>
                        <p className="text-sm font-medium text-ink">{name}</p>
                        <p className="mt-0.5 font-mono text-xs text-muted tabular-nums">
                          {formatDuration(pkg.durationMinutes, locale)}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="inline-flex items-center rounded-full border border-hairline">
                          <button
                            type="button"
                            onClick={() => updateQuantity(pkg.id, item.quantity - 1)}
                            aria-label={`Kurangi ${name}`}
                            className="inline-flex h-8 w-8 items-center justify-center"
                          >
                            <Minus size={13} aria-hidden="true" />
                          </button>
                          <span className="tabular-nums min-w-6 text-center font-mono text-xs">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(pkg.id, item.quantity + 1)}
                            aria-label={`Tambah ${name}`}
                            className="inline-flex h-8 w-8 items-center justify-center"
                          >
                            <Plus size={13} aria-hidden="true" />
                          </button>
                        </div>

                        <p className="min-w-28 text-right font-mono text-sm font-medium tabular-nums text-ink">
                          {formatIdr(pkg.priceIdr * item.quantity)}
                        </p>

                        <button
                          type="button"
                          onClick={() => removePackage(pkg.id)}
                          aria-label={`${dict.cart.remove} ${name}`}
                          className="text-muted transition-colors hover:text-accent"
                        >
                          <Trash size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-6 space-y-2 border-t border-hairline pt-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">{dict.cart.totalDuration}</span>
                  <span className="font-mono tabular-nums text-ink">
                    {formatDuration(summary.totalBlockedMinutes, locale)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-ink">{dict.cart.totalPrice}</span>
                  <span className="font-mono text-lg font-medium tabular-nums text-accent">
                    {formatIdr(summary.totalPriceIdr)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
