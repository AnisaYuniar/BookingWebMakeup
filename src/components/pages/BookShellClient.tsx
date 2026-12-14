"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "@/components/transitions/TransitionLink";
import { usePageTransition } from "@/components/transitions/context";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle,
  Minus,
  Plus,
  Ticket,
  Trash,
} from "@phosphor-icons/react";
import { servicePackages } from "@/data/packages";
import { formatDuration, formatIdr } from "@/lib/format";
import { useLocale } from "@/lib/i18n/context";
import { useCart } from "@/lib/cart/cart-store";
import {
  countMainServicePeople,
  getMaxQuantityForPackage,
  MAX_DAILY_PEOPLE,
} from "@/lib/cart/cart-logic";
import {
  computeEffectiveBlockMinutes,
  getBookingDateBounds,
} from "@/lib/booking/slot-engine";
import { BookingCalendar } from "@/components/booking/BookingCalendar";

const START_HOURS = [
  "03:00",
  "04:00",
  "05:00",
  "06:00",
  "07:00",
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
];

function getDefaultEventDate(): string {
  return getBookingDateBounds().minDate;
}

export function BookShellClient({ variant }: { variant: "guest" | "account" }) {
  const { locale, dict } = useLocale();
  const { navigate } = usePageTransition();
  const { items, summary, addPackage, updateQuantity, removePackage, clearCart } = useCart();

  const packageMap = useMemo(
    () => new Map(servicePackages.map((pkg) => [pkg.id, pkg])),
    [],
  );
  const addOns = useMemo(
    () => servicePackages.filter((pkg) => pkg.isAddOn),
    [],
  );

  const dateBounds = useMemo(() => getBookingDateBounds(), []);
  const mainPeopleCount = useMemo(
    () => countMainServicePeople(items, servicePackages),
    [items],
  );

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [eventDate, setEventDate] = useState(getDefaultEventDate);
  const [startTime, setStartTime] = useState("07:00");
  const [serviceLocation, setServiceLocation] = useState<"STUDIO" | "HOME_SERVICE">("STUDIO");
  const [serviceAddress, setServiceAddress] = useState("");
  const [skinNotes, setSkinNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [availableSlots, setAvailableSlots] = useState<string[]>(START_HOURS);
  const [isStudioOpen, setIsStudioOpen] = useState(true);
  const [slotReason, setSlotReason] = useState<
    "OK" | "OUT_OF_RANGE" | "CLOSED" | "FULL_BOOKED"
  >("OK");
  const [remainingQuota, setRemainingQuota] = useState<number>(MAX_DAILY_PEOPLE);
  const [loadedSlotKey, setLoadedSlotKey] = useState<string | null>(null);
  const [failedSlotKey, setFailedSlotKey] = useState<string | null>(null);
  const [slotRetry, setSlotRetry] = useState(0);
  const [refFiles, setRefFiles] = useState<File[]>([]);
  const [refError, setRefError] = useState<string | null>(null);

  const estimatedBlockedWithTravel = computeEffectiveBlockMinutes(
    summary.totalDurationMinutes > 0 ? summary.totalDurationMinutes : 60,
    serviceLocation,
  );
  const requestedPeople = Math.max(1, mainPeopleCount);
  const currentSlotKey = `${eventDate}:${Math.max(60, estimatedBlockedWithTravel)}:${requestedPeople}`;
  const slotsLoading = loadedSlotKey !== currentSlotKey;
  const slotError = failedSlotKey === currentSlotKey;

  useEffect(() => {
    const duration = Math.max(60, estimatedBlockedWithTravel);
    const key = `${eventDate}:${duration}:${requestedPeople}`;
    let cancelled = false;
    void fetch(
      `/api/slots?date=${encodeURIComponent(eventDate)}&duration=${duration}&people=${requestedPeople}`,
    )
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load slots");
        return (await res.json()) as {
          isOpen: boolean;
          reason?: "OK" | "OUT_OF_RANGE" | "CLOSED" | "FULL_BOOKED";
          remainingQuota?: number;
          slots: string[];
        };
      })
      .then((data) => {
        if (cancelled || !data) return;
        setFailedSlotKey(null);
        setIsStudioOpen(data.isOpen);
        setSlotReason(data.reason ?? "OK");
        setRemainingQuota(data.remainingQuota ?? MAX_DAILY_PEOPLE);
        setAvailableSlots(data.slots);
        setStartTime((prev) =>
          data.slots.includes(prev) ? prev : (data.slots[0] ?? ""),
        );
      })
      .catch(() => {
        if (!cancelled) {
          setFailedSlotKey(key);
          setAvailableSlots([]);
          setStartTime("");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadedSlotKey(key);
      });

    return () => {
      cancelled = true;
    };
  }, [eventDate, estimatedBlockedWithTravel, requestedPeople, slotRetry]);

  useEffect(() => {
    if (
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ) {
      void import("@/utils/supabase/client").then(({ createClient }) => {
        const supabase = createClient();
        supabase.auth.getSession().then(({ data }) => {
          const authUser = data.session?.user;
          if (authUser) {
            setCustomerEmail((prev) => prev || authUser.email || "");
            setCustomerName(
              (prev) => prev || (authUser.user_metadata?.full_name as string) || "",
            );
            setCustomerPhone(
              (prev) => prev || (authUser.user_metadata?.phone as string) || "",
            );
          }
        });
      });
    }

  }, []);

  const handleReferenceFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRefError(null);
    const selected = Array.from(e.target.files ?? []);
    if (selected.length > 3) {
      setRefError(
        locale === "id"
          ? "Maksimal 3 foto referensi yang dapat diunggah."
          : "Maximum 3 reference photos allowed.",
      );
      return;
    }
    const invalid = selected.find(
      (f) =>
        !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
        f.size > 5 * 1024 * 1024,
    );
    if (invalid) {
      setRefError(
        locale === "id"
          ? "Foto referensi harus JPG/PNG/WEBP dan maksimal 5 MB per file."
          : "Reference images must be JPG/PNG/WEBP and at most 5 MB each.",
      );
      return;
    }
    setRefFiles(selected);
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (items.length === 0) {
      setSubmitError(dict.bookShell.noItemsBody);
      return;
    }

    if (slotError) {
      setSubmitError(locale === "id" ? "Gagal memuat jam tersedia. Coba lagi." : "Could not load available hours. Try again.");
      return;
    }

    if (slotsLoading || !startTime) {
      setSubmitError(
        locale === "id"
          ? "Tidak ada slot jam tersedia pada tanggal tersebut. Pilih tanggal lain."
          : "No available time slots on that date. Please pick another date.",
      );
      return;
    }

    if (serviceLocation === "HOME_SERVICE" && !serviceAddress.trim()) {
      setSubmitError(
        locale === "id"
          ? "Mohon isi alamat lengkap untuk layanan Home Service."
          : "Please enter the full address for Home Service appointments.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const bookingPayload = {
        customerName,
        customerEmail,
        customerPhone,
        serviceLocation,
        serviceAddress: serviceLocation === "HOME_SERVICE" ? serviceAddress : undefined,
        eventDate,
        startTime,
        skinNotes: skinNotes || undefined,
        locale,
        items,
      };

      let res: Response;
      if (refFiles.length > 0) {
        const formData = new FormData();
        formData.set("payload", JSON.stringify(bookingPayload));
        refFiles.forEach((f) => formData.append("refFiles", f));
        res = await fetch("/api/bookings", { method: "POST", body: formData });
      } else {
        res = await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bookingPayload),
        });
      }

      const payload = (await res.json()) as {
        ticket?: { code: string };
        checkout?: { mode: "account" | "guest"; href: string };
        error?: string;
      };
      if (!res.ok || !payload.ticket || !payload.checkout?.href) {
        setSubmitError(payload.error || (locale === "id"
          ? "Gagal membuat jadwal. Periksa kembali formulir Anda."
          : "Could not submit schedule. Please check your booking details."));
        return;
      }
      clearCart();
      void navigate(payload.checkout.href);
    } catch {
      setSubmitError(
        locale === "id"
          ? "Terjadi gangguan jaringan saat memproses jadwal."
          : "Network issue while creating schedule.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={variant === "account" ? "shell-app py-8 md:py-12" : "w-full"}>
      <div className={variant === "account" ? "border-b border-hairline pb-10" : "pb-2"}>
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-accent">
          <CalendarCheck size={15} aria-hidden="true" />
          <span>RESERVE &middot; MAKE UP BY NICHA</span>
        </p>
        <h1 className={variant === "guest" ? "mt-3 font-serif text-[clamp(2rem,1.55rem+2vw,3rem)] leading-tight text-ink" : "mt-4 max-w-[18ch] text-[clamp(2.25rem,1.45rem+3.2vw,3.75rem)] font-medium leading-[1.04] tracking-[-0.025em] text-ink"}>
          {dict.bookShell.heading}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
          {dict.bookShell.lead}
        </p>

        {variant === "account" && <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/packages"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-ink/25 px-5 text-xs font-medium text-ink transition-colors hover:border-ink"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>{dict.cta.viewPackages}</span>
          </Link>
          <Link
            href="/track"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-hairline px-5 text-xs font-medium text-ink/85 transition-colors hover:border-accent hover:text-accent"
          >
            <Ticket size={14} aria-hidden="true" />
            <span>{dict.nav.track}</span>
          </Link>
        </div>}
      </div>

      {/* Stage 1: Selected Packages + Schedule Creation Form */}
      <div className="mt-8 grid gap-7 lg:grid-cols-12 lg:items-start">
        <div className={`border border-hairline bg-elevated p-6 md:p-8 lg:col-span-5 ${variant === "guest" ? "rounded-2xl" : ""}`}>
          <h2 className="text-xl font-medium text-ink">
            {dict.bookShell.cartSummaryHeading}
          </h2>

          {items.length === 0 ? (
            <div className="mt-5 border border-dashed border-hairline bg-surface/50 p-5">
              <p className="text-sm font-medium text-ink">{dict.cart.emptyTitle}</p>
              <p className="mt-2 text-sm text-muted">{dict.bookShell.noItemsBody}</p>
              <Link
                href="/packages"
                className="mt-4 inline-flex h-10 items-center rounded-full bg-accent px-5 text-sm font-medium text-on-accent"
              >
                {dict.cta.viewPackages}
              </Link>
            </div>
          ) : (
            <div className="mt-5">
              <ul className="divide-y divide-hairline">
                {items.map((item) => {
                  const pkg = packageMap.get(item.packageId);
                  if (!pkg) return null;
                  const name = locale === "id" ? pkg.nameId : pkg.nameEn;
                  return (
                    <li
                      key={item.packageId}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                    >
                      <div>
                        <p className="text-sm font-medium text-ink">{name}</p>
                        <p className="mt-0.5 font-mono text-xs text-muted tabular-nums">
                          {formatDuration(pkg.durationMinutes, locale)}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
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
                            disabled={
                              item.quantity >=
                                getMaxQuantityForPackage(
                                  pkg.id,
                                  Boolean(pkg.isAddOn),
                                ) ||
                              (!pkg.isAddOn &&
                                mainPeopleCount >= MAX_DAILY_PEOPLE)
                            }
                            onClick={() => updateQuantity(pkg.id, item.quantity + 1)}
                            aria-label={`Tambah ${name}`}
                            className="inline-flex h-8 w-8 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus size={13} aria-hidden="true" />
                          </button>
                        </div>

                        <p className="min-w-24 text-right font-mono text-sm font-medium tabular-nums text-ink">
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

              <div className="mt-5 space-y-2 border-t border-hairline pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">{dict.cart.totalDuration}</span>
                  <span className="font-mono tabular-nums text-ink">
                    {formatDuration(estimatedBlockedWithTravel, locale)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-ink">{dict.cart.totalPrice}</span>
                  <span className="font-mono text-lg font-medium tabular-nums text-accent">
                    {formatIdr(summary.totalPriceIdr)}
                  </span>
                </div>
                <p className="pt-1 text-xs text-muted">
                  {locale === "id"
                    ? "Maks 2 qty per paket; khusus Wedding Guest & Gradu Family dapat lebih dari 2 (maks 5 orang/hari). Estimasi sudah termasuk jeda istirahat 1 jam."
                    : "Max 2 qty per package; Wedding Guest & Gradu Family allow more than 2 (max 5 people/day). Duration includes 1-hour rest break."}
                </p>
              </div>
            </div>
          )}

          {addOns.length > 0 ? (
            <div className="mt-6 border-t border-hairline pt-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                {locale === "id" ? "Tambah Add-on Cepat" : "Quick Add-ons"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {addOns.map((addon) => {
                  const isSelected = items.some(
                    (item) => item.packageId === addon.id,
                  );
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      disabled={isSelected}
                      aria-disabled={isSelected}
                      onClick={() => {
                        if (!isSelected) addPackage(addon.id, false);
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-hairline disabled:hover:text-ink"
                    >
                      {isSelected ? (
                        <CheckCircle size={12} aria-hidden="true" />
                      ) : (
                        <Plus size={12} aria-hidden="true" />
                      )}
                      <span>
                        {addon.nameId} ({formatIdr(addon.priceIdr)})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <form
          onSubmit={handleCreateSchedule}
          className={`border border-hairline bg-elevated p-6 md:p-8 lg:col-span-7 ${variant === "guest" ? "rounded-2xl" : ""}`}
        >
          <h2 className="text-xl font-medium text-ink">
            {locale === "id" ? "Formulir Pembuatan Jadwal" : "Session Schedule Form"}
          </h2>
          <p className="mt-1 text-sm text-muted">{dict.bookShell.phaseNotice}</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="book-name"
                className="block font-mono text-xs uppercase tracking-[0.1em] text-muted"
              >
                {locale === "id" ? "Nama Lengkap" : "Full Name"}
              </label>
              <input
                id="book-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Alyssa Putri"
                className="mt-1.5 h-11 w-full rounded-xl border border-ink/25 bg-ground px-4 text-sm text-ink placeholder:text-muted/70"
              />
            </div>

            <div>
              <label
                htmlFor="book-phone"
                className="block font-mono text-xs uppercase tracking-[0.1em] text-muted"
              >
                {locale === "id" ? "No. WhatsApp" : "WhatsApp Number"}
              </label>
              <input
                id="book-phone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="085880001993"
                className="mt-1.5 h-11 w-full rounded-xl border border-ink/25 bg-ground px-4 text-sm text-ink placeholder:text-muted/70"
              />
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="book-email"
              className="block font-mono text-xs uppercase tracking-[0.1em] text-muted"
            >
              Email
            </label>
            <input
              id="book-email"
              type="email"
              required
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="klien@example.com"
              className="mt-1.5 h-11 w-full rounded-xl border border-ink/25 bg-ground px-4 text-sm text-ink placeholder:text-muted/70"
            />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="book-date"
                className="block font-mono text-xs uppercase tracking-[0.1em] text-muted"
              >
                {locale === "id" ? "Tanggal Acara" : "Event Date"}
              </label>
              <input
                id="book-date"
                type="date"
                required
                min={dateBounds.minDate}
                max={dateBounds.maxDate}
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-ink/25 bg-ground px-4 text-sm text-ink"
              />
              <BookingCalendar key={eventDate.slice(0, 7)} value={eventDate} min={dateBounds.minDate} max={dateBounds.maxDate} locale={locale} onChange={setEventDate} />
              {slotError && <div role="alert" className="mt-2 text-xs text-accent">{locale === "id" ? "Gagal memuat jam tersedia." : "Could not load available hours."} <button type="button" onClick={() => setSlotRetry((count) => count + 1)} className="underline">{locale === "id" ? "Coba lagi" : "Retry"}</button></div>}
              <p className="mt-1 font-mono text-[11px] text-muted">
                {slotReason === "OUT_OF_RANGE"
                  ? locale === "id"
                    ? `Minimal H-1 (${dateBounds.minDate}) s.d. ${dateBounds.maxDate}`
                    : `Min tomorrow (${dateBounds.minDate}) up to ${dateBounds.maxDate}`
                  : slotReason === "FULL_BOOKED"
                    ? locale === "id"
                      ? `Full Booked (sisa ${remainingQuota}/${MAX_DAILY_PEOPLE} orang)`
                      : `Full Booked (${remainingQuota}/${MAX_DAILY_PEOPLE} left)`
                    : locale === "id"
                      ? `Sisa kuota: ${remainingQuota}/${MAX_DAILY_PEOPLE} orang`
                      : `Daily quota left: ${remainingQuota}/${MAX_DAILY_PEOPLE}`}
              </p>
            </div>

            <div>
              <label
                htmlFor="book-time"
                className="block font-mono text-xs uppercase tracking-[0.1em] text-muted"
              >
                {locale === "id" ? "Jam Mulai" : "Start Time"}
              </label>
              <select
                id="book-time"
                value={startTime}
                disabled={slotsLoading || availableSlots.length === 0}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-ink/25 bg-ground px-3 text-sm text-ink disabled:opacity-60"
              >
                {availableSlots.length === 0 ? (
                  <option value="">
                    {slotError
                      ? locale === "id" ? "Gagal memuat jam" : "Hours unavailable"
                      : slotReason === "OUT_OF_RANGE"
                      ? locale === "id"
                        ? "Di Luar Rentang (H-1..1 Bln)"
                        : "Out of Booking Window"
                      : !isStudioOpen
                        ? locale === "id"
                          ? "Studio Tutup"
                          : "Studio Closed"
                        : locale === "id"
                          ? "Full Booked (Maks 5 Orang)"
                          : "Full Booked (Max 5 People)"}
                  </option>
                ) : (
                  availableSlots.map((hour) => (
                    <option key={hour} value={hour}>
                      {hour} WIB
                    </option>
                  ))
                )}
              </select>
            </div>

          </div>

          <div className="mt-4">
            <span className="block font-mono text-xs uppercase tracking-[0.1em] text-muted">
              {locale === "id" ? "Lokasi Layanan" : "Service Location"}
            </span>
            <div className="mt-2 flex flex-wrap gap-2.5">
              <button
                type="button"
                aria-pressed={serviceLocation === "STUDIO"}
                onClick={() => setServiceLocation("STUDIO")}
                className={`h-10 rounded-full border px-5 text-xs font-medium transition-colors ${
                  serviceLocation === "STUDIO"
                    ? "border-accent bg-accent text-on-accent"
                    : "border-hairline bg-ground text-ink hover:border-ink/40"
                }`}
              >
                {locale === "id" ? "Studio Make Up by Nicha" : "Make Up by Nicha Studio"}
              </button>
              <button
                type="button"
                aria-pressed={serviceLocation === "HOME_SERVICE"}
                onClick={() => setServiceLocation("HOME_SERVICE")}
                className={`h-10 rounded-full border px-5 text-xs font-medium transition-colors ${
                  serviceLocation === "HOME_SERVICE"
                    ? "border-accent bg-accent text-on-accent"
                    : "border-hairline bg-ground text-ink hover:border-ink/40"
                }`}
              >
                Home Service (+30m buffer)
              </button>
            </div>
          </div>

          {serviceLocation === "HOME_SERVICE" ? (
            <div className="mt-4">
              <label
                htmlFor="book-address"
                className="block font-mono text-xs uppercase tracking-[0.1em] text-muted"
              >
                {locale === "id" ? "Alamat Lengkap Home Service" : "Home Service Address"}
              </label>
              <input
                id="book-address"
                type="text"
                required
                value={serviceAddress}
                onChange={(e) => setServiceAddress(e.target.value)}
                placeholder="Kedung Sentul RT 1 RW 4, Bujel, Mojoroto, Kediri"
                className="mt-1.5 h-11 w-full rounded-xl border border-ink/25 bg-ground px-4 text-sm text-ink placeholder:text-muted/70"
              />
            </div>
          ) : null}

          <div className="mt-4">
            <label
              htmlFor="book-notes"
              className="block font-mono text-xs uppercase tracking-[0.1em] text-muted"
            >
              {locale === "id" ? "Catatan Kulit atau Gaya (Opsional)" : "Skin & Style Notes (Optional)"}
            </label>
            <textarea
              id="book-notes"
              rows={2}
              value={skinNotes}
              onChange={(e) => setSkinNotes(e.target.value)}
              placeholder={
                locale === "id"
                  ? "Contoh: Kulit agak kering di pipi, suka lip warna rosewood lembut"
                  : "Example: Slightly dry cheeks, prefer soft rosewood lip finish"
              }
              className="mt-1.5 w-full rounded-xl border border-ink/25 bg-ground px-4 py-2.5 text-sm text-ink placeholder:text-muted/70"
            />
          </div>

          <div className="mt-4">
            <label
              htmlFor="book-references"
              className="block font-mono text-xs uppercase tracking-[0.1em] text-muted"
            >
              {locale === "id"
                ? "Foto Referensi Makeup (Maks 3 file, JPG/PNG/WEBP, 5 MB)"
                : "Makeup Reference Photos (Max 3 files, JPG/PNG/WEBP, 5 MB)"}
            </label>
            <input
              id="book-references"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={handleReferenceFilesChange}
              className="mt-1.5 block w-full text-xs text-muted file:mr-3 file:rounded-full file:border file:border-ink/25 file:bg-surface file:px-4 file:py-2 file:text-xs file:font-medium file:text-ink"
            />
            {refFiles.length > 0 ? (
              <p className="mt-1.5 font-mono text-xs text-ink">
                {refFiles.length} {locale === "id" ? "foto dipilih" : "photo(s) selected"}:{" "}
                {refFiles.map((f) => f.name).join(", ")}
              </p>
            ) : null}
            {refError ? (
              <p role="alert" className="mt-1.5 text-xs text-accent">
                {refError}
              </p>
            ) : null}
          </div>

          {submitError ? (
            <p role="alert" className="mt-4 border border-accent bg-accent/10 px-4 py-3 text-sm text-ink">
              {submitError}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={submitting || items.length === 0 || slotsLoading || slotError || availableSlots.length === 0}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-7 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              <CalendarCheck size={17} aria-hidden="true" />
              <span>
                {submitting
                  ? locale === "id"
                    ? "Menerbitkan Tiket..."
                    : "Issuing Ticket..."
                  : locale === "id"
                    ? "Lanjut ke Pembayaran"
                    : "Continue to Payment"}
              </span>
            </button>
          </div>
        </form>
      </div>

    </section>
  );
}
