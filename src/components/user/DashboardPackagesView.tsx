"use client";

import React, { useMemo, useState } from "react";
import Link from "@/components/transitions/TransitionLink";
import {
  ArrowRight,
  Check,
  Clock,
  Minus,
  Plus,
  ShoppingBag,
  Trash,
  Users,
} from "@phosphor-icons/react";
import type { PackageCategory, ServicePackageData } from "@/data/packages";
import { BOOKING_SLOT_MINUTES } from "@/lib/booking/constants";
import { formatDuration, formatIdr } from "@/lib/format";
import { useLocale } from "@/lib/i18n/context";
import { useCart } from "@/lib/cart/cart-store";
import {
  countMainServicePeople,
  getMaxQuantityForPackage,
  MAX_DAILY_PEOPLE,
  summarizeCart,
} from "@/lib/cart/cart-logic";
import { calculatePayableNow } from "@/lib/booking/payment-scheme";

type CategoryFilter = "ALL" | PackageCategory;

const CATEGORY_LABELS: Record<CategoryFilter, { id: string; en: string }> = {
  ALL: { id: "Semua Paket", en: "All Packages" },
  REGULAR: { id: "Regular Makeup", en: "Regular Makeup" },
  SPECIAL_OCCASION: { id: "Special Occasion", en: "Special Occasion" },
  ADD_ON: { id: "Add-on", en: "Add-on" },
};

export function DashboardPackagesView({
  packages,
}: {
  packages: ServicePackageData[];
}) {
  const { locale } = useLocale();
  const id = locale === "id";
  const { items, addPackage, updateQuantity, removePackage, clearCart } =
    useCart();
  const [category, setCategory] = useState<CategoryFilter>("ALL");

  const packageMap = useMemo(
    () => new Map(packages.map((pkg) => [pkg.id, pkg])),
    [packages],
  );

  const qtyByPkg = useMemo(
    () => new Map(items.map((item) => [item.packageId, item.quantity])),
    [items],
  );

  const summary = useMemo(
    () => summarizeCart(items, packages),
    [items, packages],
  );

  const mainPeopleCount = useMemo(
    () => countMainServicePeople(items, packages),
    [items, packages],
  );

  const dp50Estimate = useMemo(
    () => calculatePayableNow(summary.totalPriceIdr, "DP_50"),
    [summary.totalPriceIdr],
  );

  const visiblePackages = useMemo(() => {
    const activeOnly = packages.filter((pkg) => pkg.isActive);
    if (category === "ALL") return activeOnly;
    return activeOnly.filter((pkg) => pkg.category === category);
  }, [packages, category]);

  const cartLines = useMemo(
    () =>
      items
        .map((item) => {
          const pkg = packageMap.get(item.packageId);
          if (!pkg) return null;
          return {
            pkg,
            quantity: item.quantity,
            lineSubtotal: pkg.priceIdr * item.quantity,
          };
        })
        .filter((line): line is NonNullable<typeof line> => line !== null),
    [items, packageMap],
  );

  const canAddMore = (pkg: ServicePackageData, currentQty: number) => {
    const maxForPkg = getMaxQuantityForPackage(
      pkg.id,
      Boolean(pkg.isAddOn || pkg.category === "ADD_ON"),
    );
    if (currentQty >= maxForPkg) return false;
    const isAddOn = Boolean(pkg.isAddOn || pkg.category === "ADD_ON");
    if (!isAddOn && mainPeopleCount >= MAX_DAILY_PEOPLE) return false;
    return true;
  };

  return (
    <div className="space-y-6">
      {/* Header + Category Filter Pills */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
            {id ? "Katalog & Pemesanan" : "Catalog & Booking"}
          </p>
          <h1 className="mt-1.5 font-serif text-[clamp(1.8rem,1.25rem+1.6vw,2.6rem)] font-medium leading-tight tracking-[-0.02em] text-ink">
            {id ? "Pilih Paket Makeup" : "Select Makeup Packages"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {id
              ? `Pilih paket riasan & add-on ke Cart Order (maks. ${MAX_DAILY_PEOPLE} orang per hari) lalu lanjutkan ke pemilihan jadwal.`
              : `Add makeup packages & add-ons to your Cart Order (max ${MAX_DAILY_PEOPLE} people/day) then continue to schedule selection.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["ALL", "REGULAR", "SPECIAL_OCCASION", "ADD_ON"] as const).map(
            (key) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                className={`h-9 rounded-full border px-4 font-mono text-xs uppercase tracking-[0.06em] transition-colors ${
                  category === key
                    ? "border-accent bg-accent text-on-accent"
                    : "border-hairline bg-elevated text-ink hover:border-ink/40"
                }`}
              >
                {CATEGORY_LABELS[key][locale]}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Main Split: Package Cards (Left) + Sticky Cart Order & Subtotal (Right) */}
      <div className="grid gap-6 xl:grid-cols-12 xl:items-start">
        {/* Left: Package Grid */}
        <section
          aria-label={id ? "Daftar Paket Layanan" : "Service Package List"}
          className="grid gap-4 sm:grid-cols-2 xl:col-span-8"
        >
          {visiblePackages.map((pkg) => {
            const currentQty = qtyByPkg.get(pkg.id) ?? 0;
            const addAllowed = canAddMore(pkg, currentQty);
            const title = id ? pkg.nameId : pkg.nameEn;
            const desc = id ? pkg.descriptionId : pkg.descriptionEn;
            const includes = id ? pkg.includesId : pkg.includesEn;
            const catLabel = CATEGORY_LABELS[pkg.category][locale];

            return (
              <article
                key={pkg.id}
                data-testid={`dashboard-pkg-${pkg.slug}`}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-elevated transition-all ${
                  currentQty > 0
                    ? "border-accent shadow-[0_10px_28px_rgba(125,24,42,0.1)]"
                    : "border-hairline hover:border-ink/30"
                }`}
              >
                <div>
                  {/* Package Image & Badges */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={pkg.imageUrl}
                      alt={title}
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-elevated/95 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm backdrop-blur-sm">
                      {catLabel}
                    </span>
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-ethos/95 px-2.5 py-1 font-mono text-[10px] font-medium tabular-nums text-ethos-fg shadow-sm">
                      <Clock size={11} aria-hidden="true" />
                      <span>{formatDuration(BOOKING_SLOT_MINUTES, locale)}</span>
                    </span>
                  </div>

                  {/* Package Body */}
                  <div className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-serif text-xl font-medium leading-snug text-ink">
                        {title}
                      </h2>
                      <p className="shrink-0 font-mono text-sm font-semibold tabular-nums text-accent">
                        {formatIdr(pkg.priceIdr)}
                      </p>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      {desc}
                    </p>

                    {includes.length > 0 ? (
                      <ul className="mt-3 space-y-1 border-t border-hairline pt-3">
                        {includes.slice(0, 3).map((point) => (
                          <li
                            key={point}
                            className="flex items-start gap-2 text-xs text-ink/90"
                          >
                            <Check
                              size={13}
                              weight="bold"
                              className="mt-0.5 shrink-0 text-accent"
                              aria-hidden="true"
                            />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>

                {/* Card Footer: Add or Qty Stepper */}
                <div className="border-t border-hairline bg-surface/40 px-4 py-3 sm:px-5">
                  {currentQty === 0 ? (
                    <button
                      type="button"
                      disabled={!addAllowed}
                      onClick={() => addPackage(pkg.id, false)}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-accent px-4 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus size={14} aria-hidden="true" />
                      <span>
                        {addAllowed
                          ? id
                            ? "Tambah ke Cart Order"
                            : "Add to Cart Order"
                          : id
                            ? `Kuota Maks. ${MAX_DAILY_PEOPLE} Orang Tercapai`
                            : `Max ${MAX_DAILY_PEOPLE} People Reached`}
                      </span>
                    </button>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-ground p-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(pkg.id, currentQty - 1)
                          }
                          aria-label={`${id ? "Kurangi" : "Decrease"} ${title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface"
                        >
                          <Minus size={14} aria-hidden="true" />
                        </button>
                        <span className="min-w-[24px] text-center font-mono text-xs font-semibold tabular-nums text-ink">
                          {currentQty}
                        </span>
                        <button
                          type="button"
                          disabled={!addAllowed}
                          onClick={() =>
                            updateQuantity(pkg.id, currentQty + 1)
                          }
                          aria-label={`${id ? "Tambah" : "Increase"} ${title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent text-on-accent transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus size={14} aria-hidden="true" />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                          Subtotal
                        </p>
                        <p className="font-mono text-xs font-semibold tabular-nums text-ink">
                          {formatIdr(pkg.priceIdr * currentQty)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </section>

        {/* Right: Sticky Cart Order & Subtotal Summary */}
        <aside
          data-testid="dashboard-cart-order"
          aria-label={id ? "Ringkasan Cart Order" : "Cart Order Summary"}
          className="rounded-2xl border border-hairline bg-elevated p-5 shadow-[0_12px_36px_rgba(27,22,21,0.06)] xl:sticky xl:top-6 xl:col-span-4"
        >
          <div className="flex items-center justify-between gap-2 border-b border-hairline pb-4">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blush text-accent"
              >
                <ShoppingBag size={18} />
              </span>
              <div>
                <h2 className="font-serif text-xl font-medium text-ink">
                  Cart Order
                </h2>
                <p className="font-mono text-[11px] text-muted">
                  {summary.itemCount} {id ? "item dipilih" : "items selected"}
                </p>
              </div>
            </div>

            {cartLines.length > 0 ? (
              <button
                type="button"
                onClick={clearCart}
                className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted transition-colors hover:text-accent"
              >
                {id ? "Kosongkan" : "Clear"}
              </button>
            ) : null}
          </div>

          {cartLines.length === 0 ? (
            <div className="my-5 rounded-xl border border-dashed border-hairline bg-surface/50 px-4 py-8 text-center">
              <ShoppingBag
                size={26}
                className="mx-auto text-muted"
                aria-hidden="true"
              />
              <p className="mt-2.5 text-xs leading-relaxed text-muted">
                {id
                  ? "Cart order Anda masih kosong. Pilih paket di samping untuk menghitung subtotal otomatis."
                  : "Your cart order is empty. Select packages on the left to calculate your subtotal automatically."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-hairline py-2">
              {cartLines.map(({ pkg, quantity, lineSubtotal }) => {
                const title = id ? pkg.nameId : pkg.nameEn;
                const addAllowed = canAddMore(pkg, quantity);
                return (
                  <li key={pkg.id} className="py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink">{title}</p>
                        <p className="font-mono text-[11px] tabular-nums text-muted">
                          {formatIdr(pkg.priceIdr)} &times; {quantity}
                        </p>
                      </div>
                      <p className="shrink-0 font-mono text-sm font-semibold tabular-nums text-ink">
                        {formatIdr(lineSubtotal)}
                      </p>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1 rounded-full border border-hairline bg-ground p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(pkg.id, quantity - 1)}
                          aria-label={`${id ? "Kurangi di cart" : "Decrease in cart"} ${title}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink hover:bg-surface"
                        >
                          <Minus size={12} aria-hidden="true" />
                        </button>
                        <span className="min-w-[20px] text-center font-mono text-xs font-medium tabular-nums text-ink">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          disabled={!addAllowed}
                          onClick={() => updateQuantity(pkg.id, quantity + 1)}
                          aria-label={`${id ? "Tambah di cart" : "Increase in cart"} ${title}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink hover:bg-surface disabled:opacity-40"
                        >
                          <Plus size={12} aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removePackage(pkg.id)}
                        aria-label={`${id ? "Hapus" : "Remove"} ${title}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-accent/10 hover:text-accent"
                      >
                        <Trash size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Subtotal & Estimation Breakdown */}
          <dl className="space-y-2.5 border-t border-hairline pt-4 text-xs">
            <div className="flex items-center justify-between gap-2 text-muted">
              <dt className="inline-flex items-center gap-1.5">
                <Users size={13} aria-hidden="true" />
                <span>{id ? "Kuota Orang Utama" : "Main Service People"}</span>
              </dt>
              <dd className="font-mono font-medium tabular-nums text-ink">
                {mainPeopleCount} / {MAX_DAILY_PEOPLE}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2 text-muted">
              <dt className="inline-flex items-center gap-1.5">
                <Clock size={13} aria-hidden="true" />
                <span>{id ? "Durasi Sesi Reservasi" : "Booking Session Duration"}</span>
              </dt>
              <dd className="font-mono font-medium tabular-nums text-ink">
                {summary.totalBlockedMinutes > 0
                  ? formatDuration(summary.totalBlockedMinutes, locale)
                  : "-"}
              </dd>
            </div>

            <div className="flex items-baseline justify-between gap-2 border-t border-hairline pt-3">
              <dt className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-ink">
                Subtotal
              </dt>
              <dd
                data-testid="dashboard-cart-subtotal"
                className="font-mono text-xl font-semibold tabular-nums text-ink"
              >
                {formatIdr(summary.totalPriceIdr)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl bg-blush/55 px-3 py-2 text-ink">
              <dt className="font-mono text-[11px] uppercase tracking-[0.06em] text-accent">
                {id ? "Estimasi DP 50%" : "50% Deposit Est."}
              </dt>
              <dd
                data-testid="dashboard-cart-dp"
                className="font-mono text-xs font-semibold tabular-nums text-accent"
              >
                {formatIdr(dp50Estimate)}
              </dd>
            </div>
          </dl>

          {/* Checkout CTA */}
          <div className="mt-5">
            {cartLines.length > 0 ? (
              <Link
                href="/book#schedule"
                data-testid="dashboard-cart-checkout"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover"
              >
                <span>
                  {id ? "Lanjut Pilih Jadwal" : "Continue to Schedule"}
                </span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-surface px-5 text-xs font-medium text-muted"
              >
                <span>
                  {id
                    ? "Pilih Paket Terlebih Dahulu"
                    : "Select a Package First"}
                </span>
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
