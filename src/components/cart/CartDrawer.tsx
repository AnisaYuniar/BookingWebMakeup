"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "@/components/transitions/TransitionLink";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Minus, Plus, Trash, X } from "@phosphor-icons/react";
import { servicePackages } from "@/data/packages";
import { formatDuration, formatIdr } from "@/lib/format";
import { BOOKING_SLOT_MINUTES } from "@/lib/booking/constants";
import { useLocale } from "@/lib/i18n/context";
import { useCart } from "@/lib/cart/cart-store";

export function CartDrawer() {
  const { locale, dict } = useLocale();
  const {
    items,
    summary,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removePackage,
  } = useCart();
  const prefersReduced = useReducedMotion();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isDrawerOpen) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeDrawer();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  const packageMap = new Map(servicePackages.map((pkg) => [pkg.id, pkg]));

  return (
    <AnimatePresence>
      {isDrawerOpen ? (
        <div
          className="fixed inset-0 flex justify-end"
          style={{ zIndex: "var(--z-drawer)" }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-drawer-title"
        >
          <motion.button
            type="button"
            aria-label={dict.nav.closeMenu}
            onClick={closeDrawer}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.01 : 0.25 }}
            className="fixed inset-0 bg-ink/45 backdrop-blur-xs"
          />

          <motion.aside
            initial={prefersReduced ? { opacity: 0 } : { x: "100%" }}
            animate={prefersReduced ? { opacity: 1 } : { x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { x: "100%" }}
            transition={
              prefersReduced
                ? { duration: 0.01 }
                : { duration: 0.36, ease: [0.22, 1, 0.36, 1] }
            }
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-hairline bg-ground text-ink shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-hairline px-6 py-5">
              <div>
                <h2 id="cart-drawer-title" className="text-lg font-medium tracking-[-0.01em]">
                  {dict.cart.title}
                </h2>
                <p className="mt-0.5 text-xs text-muted">{dict.cart.singleSessionNote}</p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeDrawer}
                aria-label={dict.nav.closeMenu}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline text-ink transition-colors hover:border-ink/40"
              >
                <X size={18} weight="regular" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-start justify-center gap-4 border border-dashed border-hairline bg-surface/50 p-6">
                  <p className="text-base font-medium text-ink">{dict.cart.emptyTitle}</p>
                  <p className="text-sm text-muted">{dict.cart.emptyBody}</p>
                  <Link
                    href="/packages"
                    onClick={closeDrawer}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-ink/25 px-4 text-sm font-medium text-ink transition-colors hover:border-ink"
                  >
                    <span>{dict.cta.viewPackages}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-hairline">
                  {items.map((item) => {
                    const pkg = packageMap.get(item.packageId);
                    if (!pkg) return null;
                    const title = locale === "id" ? pkg.nameId : pkg.nameEn;
                    return (
                      <li key={item.packageId} className="flex gap-4 py-5 first:pt-0">
                        <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-surface">
                          <Image
                            src={pkg.imageUrl}
                            alt={title}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-medium leading-snug text-ink">
                                {title}
                              </p>
                              <p className="mt-1 font-mono text-xs text-muted tabular-nums">
                                {formatDuration(BOOKING_SLOT_MINUTES, locale)} {locale === "id" ? "per reservasi" : "per booking"}
                              </p>
                            </div>
                            <p className="font-mono text-sm font-medium text-ink tabular-nums">
                              {formatIdr(pkg.priceIdr * item.quantity)}
                            </p>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="inline-flex items-center rounded-full border border-hairline">
                              <button
                                type="button"
                                onClick={() => updateQuantity(pkg.id, item.quantity - 1)}
                                aria-label={`Kurangi jumlah ${title}`}
                                className="inline-flex h-8 w-8 items-center justify-center text-ink transition-colors hover:text-accent"
                              >
                                <Minus size={13} aria-hidden="true" />
                              </button>
                              <span className="tabular-nums min-w-7 text-center font-mono text-xs">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(pkg.id, item.quantity + 1)}
                                aria-label={`Tambah jumlah ${title}`}
                                className="inline-flex h-8 w-8 items-center justify-center text-ink transition-colors hover:text-accent"
                              >
                                <Plus size={13} aria-hidden="true" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => removePackage(pkg.id)}
                              aria-label={`${dict.cart.remove} ${title}`}
                              className="inline-flex items-center gap-1 text-xs text-muted transition-colors hover:text-accent"
                            >
                              <Trash size={14} aria-hidden="true" />
                              <span>{dict.cart.remove}</span>
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {items.length > 0 ? (
              <div className="border-t border-hairline bg-surface/65 px-6 py-5">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted">{dict.cart.totalDuration}</span>
                    <span className="font-mono tabular-nums text-ink">
                      {formatDuration(summary.totalBlockedMinutes, locale)}
                    </span>
                  </div>
                  <p className="text-xs text-muted">
                    {dict.cart.bufferIncluded}
                  </p>
                  <div className="flex items-baseline justify-between border-t border-hairline pt-3">
                    <span className="font-medium text-ink">{dict.cart.totalPrice}</span>
                    <span className="font-mono text-lg font-medium tabular-nums text-accent">
                      {formatIdr(summary.totalPriceIdr)}
                    </span>
                  </div>
                </div>

                <Link
                  href="/book#schedule"
                  onClick={closeDrawer}
                  className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
                >
                  <span>{dict.cta.proceedBooking}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
