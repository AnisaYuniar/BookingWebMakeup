"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle,
  MagnifyingGlass,
  Minus,
  Plus,
  Ticket,
  Trash,
} from "@phosphor-icons/react";
import { servicePackages } from "@/data/packages";
import { site } from "@/data/site";
import { formatDuration, formatIdr } from "@/lib/format";
import { useLocale } from "@/lib/i18n/context";
import { useCart } from "@/lib/cart/cart-store";
import {
  DEMO_TICKET,
  findBookingTicketLocal,
  saveBookingTicket,
  updateLocalTicketStatus,
  type BookingStatus,
  type BookingTicket,
} from "@/lib/booking/tickets";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

const START_HOURS = [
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
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return tomorrow.toISOString().slice(0, 10);
}

function getStatusBadgeLabel(status: BookingStatus, locale: "id" | "en"): string {
  const labels: Record<BookingStatus, { id: string; en: string }> = {
    PENDING_PAYMENT: { id: "Menunggu Pembayaran", en: "Awaiting Payment" },
    WAITING_VERIFICATION: { id: "Menunggu Verifikasi Admin", en: "Awaiting Admin Verification" },
    PAYMENT_REJECTED: { id: "Bukti Ditolak", en: "Proof Rejected" },
    VERIFIED_PAID: { id: "Terkonfirmasi", en: "Confirmed & Paid" },
    COMPLETED: { id: "Selesai", en: "Completed" },
  };
  return labels[status]?.[locale] ?? status;
}

export function BookShellClient() {
  const { locale, dict } = useLocale();
  const { items, summary, addPackage, updateQuantity, removePackage, clearCart } = useCart();

  const packageMap = useMemo(
    () => new Map(servicePackages.map((pkg) => [pkg.id, pkg])),
    [],
  );
  const addOns = useMemo(
    () => servicePackages.filter((pkg) => pkg.isAddOn),
    [],
  );

  const [userId, setUserId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [eventDate, setEventDate] = useState(getDefaultEventDate);
  const [startTime, setStartTime] = useState("07:00");
  const [serviceLocation, setServiceLocation] = useState<"STUDIO" | "HOME_SERVICE">("STUDIO");
  const [serviceAddress, setServiceAddress] = useState("");
  const [paymentMethodCode, setPaymentMethodCode] = useState("BCA_VA");
  const [skinNotes, setSkinNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [ticketQuery, setTicketQuery] = useState("");
  const [activeTicket, setActiveTicket] = useState<BookingTicket | null>(null);
  const [lookupFeedback, setLookupFeedback] = useState<string | null>(null);
  const [confirmingPayment, setConfirmingPayment] = useState(false);

  const lookupTicket = useCallback(async (rawCode: string, syncInput = false) => {
    const normalized = rawCode.trim().toUpperCase();
    if (!normalized) return;

    const localFirst = findBookingTicketLocal(normalized);
    if (syncInput) {
      setTicketQuery(normalized);
    }
    if (localFirst) {
      setActiveTicket(localFirst);
      setLookupFeedback(null);
    }

    let found: BookingTicket | null = localFirst;
    try {
      const res = await fetch(`/api/bookings/track?code=${encodeURIComponent(normalized)}`);
      if (res.ok) {
        const json = (await res.json()) as { ticket?: BookingTicket | null };
        if (json.ticket) {
          found = json.ticket;
        }
      }
    } catch {
      // Retain local store ticket
    }

    setActiveTicket(found);
    setLookupFeedback(
      found
        ? null
        : locale === "id"
          ? `Tiket ${normalized} tidak ditemukan. Periksa kembali kode atau buat jadwal baru.`
          : `Ticket ${normalized} was not found. Check the code or submit a schedule above.`,
    );
  }, [locale]);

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
            setUserId(authUser.id);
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

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const codeParam = params.get("code");
      if (codeParam) {
        void Promise.resolve().then(() => lookupTicket(codeParam, true));
      }
    }
  }, [lookupTicket]);

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (items.length === 0) {
      setSubmitError(dict.bookShell.noItemsBody);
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
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          serviceLocation,
          serviceAddress: serviceLocation === "HOME_SERVICE" ? serviceAddress : undefined,
          eventDate,
          startTime,
          paymentMethodCode,
          skinNotes: skinNotes || undefined,
          userId,
          locale,
          items,
        }),
      });

      const payload = (await res.json()) as { ticket?: BookingTicket; error?: string };
      if (!res.ok || !payload.ticket) {
        setSubmitError(
          payload.error ||
            (locale === "id"
              ? "Gagal membuat jadwal. Periksa kembali formulir Anda."
              : "Could not submit schedule. Please check your booking details."),
        );
        return;
      }

      saveBookingTicket(payload.ticket);
      setActiveTicket(payload.ticket);
      setTicketQuery(payload.ticket.code);
      setLookupFeedback(null);
      clearCart();

      const trackEl = document.getElementById("track");
      trackEl?.scrollIntoView({ behavior: "smooth", block: "start" });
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

  const handleConfirmPayment = async () => {
    if (!activeTicket) return;
    setConfirmingPayment(true);
    const note =
      locale === "id"
        ? `Konfirmasi transfer dikirim oleh ${activeTicket.customerName} untuk verifikasi admin.`
        : `Transfer confirmation submitted by ${activeTicket.customerName} for admin review.`;

    try {
      await fetch("/api/bookings/track", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: activeTicket.code,
          senderName: activeTicket.customerName,
          note,
        }),
      });
    } catch {
      // Proceed with local ticket update
    }

    const updated = updateLocalTicketStatus(
      activeTicket.code,
      "WAITING_VERIFICATION",
      note,
    );
    if (updated) {
      setActiveTicket(updated);
    }
    setConfirmingPayment(false);
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void lookupTicket(ticketQuery);
  };

  const estimatedBlockedWithTravel =
    summary.totalBlockedMinutes + (serviceLocation === "HOME_SERVICE" ? 30 : 0);

  return (
    <section className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24">
      <div className="border-b border-hairline pb-10">
        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-accent">
          <CalendarCheck size={15} aria-hidden="true" />
          <span>RESERVE &middot; MAKE UP BY NICHA</span>
        </p>
        <SplitHeadline
          as="h1"
          text={dict.bookShell.heading}
          intro
          className="mt-4 max-w-[18ch] text-[clamp(2.25rem,1.45rem+3.2vw,3.75rem)] font-medium leading-[1.04] tracking-[-0.025em] text-ink"
        />
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
          {dict.bookShell.lead}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/packages"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-ink/25 px-5 text-xs font-medium text-ink transition-colors hover:border-ink"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>{dict.cta.viewPackages}</span>
          </Link>
          <a
            href="#track"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-hairline px-5 text-xs font-medium text-ink/85 transition-colors hover:border-accent hover:text-accent"
          >
            <Ticket size={14} aria-hidden="true" />
            <span>{dict.nav.track}</span>
          </a>
        </div>
      </div>

      {/* Stage 1: Selected Packages + Schedule Creation Form */}
      <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:items-start">
        <div className="border border-hairline bg-elevated p-6 md:p-8 lg:col-span-5">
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
                            onClick={() => updateQuantity(pkg.id, item.quantity + 1)}
                            aria-label={`Tambah ${name}`}
                            className="inline-flex h-8 w-8 items-center justify-center"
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
              </div>
            </div>
          )}

          {addOns.length > 0 ? (
            <div className="mt-6 border-t border-hairline pt-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                {locale === "id" ? "Tambah Add-on Cepat" : "Quick Add-ons"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {addOns.map((addon) => (
                  <button
                    key={addon.id}
                    type="button"
                    onClick={() => addPackage(addon.id, false)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                  >
                    <Plus size={12} aria-hidden="true" />
                    <span>
                      {addon.nameId} ({formatIdr(addon.priceIdr)})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <form
          onSubmit={handleCreateSchedule}
          className="border border-hairline bg-elevated p-6 md:p-8 lg:col-span-7"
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

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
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
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-ink/25 bg-ground px-4 text-sm text-ink"
              />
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
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-ink/25 bg-ground px-3 text-sm text-ink"
              >
                {START_HOURS.map((hour) => (
                  <option key={hour} value={hour}>
                    {hour} WIB
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="book-payment"
                className="block font-mono text-xs uppercase tracking-[0.1em] text-muted"
              >
                {locale === "id" ? "Metode Transfer" : "Payment Method"}
              </label>
              <select
                id="book-payment"
                value={paymentMethodCode}
                onChange={(e) => setPaymentMethodCode(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-ink/25 bg-ground px-3 text-sm text-ink"
              >
                <option value="BCA_VA">Transfer BCA</option>
                <option value="MANDIRI_TRF">Transfer Mandiri</option>
                <option value="QRIS_STUDIO">QRIS Make Up by Nicha</option>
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
                placeholder="Jl. Kemang Selatan No. 12, Jakarta Selatan"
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

          {submitError ? (
            <p role="alert" className="mt-4 border border-accent bg-accent/10 px-4 py-3 text-sm text-ink">
              {submitError}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-7 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              <CalendarCheck size={17} aria-hidden="true" />
              <span>
                {submitting
                  ? locale === "id"
                    ? "Menerbitkan Tiket..."
                    : "Issuing Ticket..."
                  : locale === "id"
                    ? "Buat Jadwal & Terbitkan Tiket"
                    : "Create Schedule & Issue Ticket"}
              </span>
            </button>
          </div>
        </form>
      </div>

      {/* Stage 2: Integrated Track Ticket Status (#track) */}
      <div
        id="track"
        className="mt-20 scroll-mt-24 border-t border-hairline pt-14"
      >
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
              TRACK TICKET STATUS
            </p>
            <h2 className="mt-3 text-3xl font-medium tracking-[-0.02em] text-ink md:text-4xl">
              {dict.trackShell.heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted md:text-base">
              {dict.trackShell.lead}
            </p>

            <form onSubmit={handleTrackSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
              <label htmlFor="ticket-code-input" className="sr-only">
                {dict.trackShell.heading}
              </label>
              <input
                id="ticket-code-input"
                type="text"
                value={ticketQuery}
                onChange={(e) => setTicketQuery(e.target.value)}
                placeholder={dict.trackShell.ticketPlaceholder}
                className="h-12 flex-1 rounded-full border border-ink/25 bg-elevated px-5 font-mono text-sm uppercase tracking-[0.06em] text-ink placeholder:text-muted/70"
              />
              <button
                type="submit"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
              >
                <MagnifyingGlass size={16} aria-hidden="true" />
                <span>{dict.trackShell.checkButton}</span>
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted">
              <span>{locale === "id" ? "Contoh tiket:" : "Sample ticket:"}</span>
              <button
                type="button"
                onClick={() => {
                  setTicketQuery(DEMO_TICKET.code);
                  void lookupTicket(DEMO_TICKET.code);
                }}
                className="rounded-full border border-hairline bg-surface px-3 py-1 font-mono text-ink transition-colors hover:border-accent hover:text-accent"
              >
                {DEMO_TICKET.code}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            {activeTicket ? (
              <div className="border border-hairline bg-elevated p-6 md:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-5">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
                      {locale === "id" ? "Tiket Reservasi Aktif" : "Active Booking Ticket"}
                    </p>
                    <h3 className="mt-1 font-mono text-2xl font-medium tracking-[-0.01em] text-ink">
                      {activeTicket.code}
                    </h3>
                    <p className="mt-1 text-sm text-muted">
                      {activeTicket.customerName} &middot; {activeTicket.eventDate} &middot;{" "}
                      {activeTicket.startTime} WIB
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blush px-3.5 py-1 font-mono text-xs font-medium text-ink">
                      <CheckCircle size={14} aria-hidden="true" />
                      <span>{getStatusBadgeLabel(activeTicket.status, locale)}</span>
                    </span>
                    <p className="mt-2 font-mono text-lg font-medium tabular-nums text-accent">
                      {formatIdr(activeTicket.totalAmountIdr)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 border-b border-hairline pb-5 text-sm sm:grid-cols-2">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.1em] text-muted">
                      {locale === "id" ? "Paket Terpilih" : "Booked Packages"}
                    </p>
                    <ul className="mt-2 space-y-1">
                      {activeTicket.items.map((item) => (
                        <li key={item.packageId} className="flex justify-between gap-2 text-ink">
                          <span>
                            {item.name} &times; {item.quantity}
                          </span>
                          <span className="font-mono tabular-nums">
                            {formatIdr(item.unitPriceIdr * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.1em] text-muted">
                      {locale === "id" ? "Lokasi & Estimasi" : "Location & Duration"}
                    </p>
                    <p className="mt-2 text-ink">
                      {activeTicket.serviceLocation === "STUDIO"
                        ? locale === "id"
                          ? "Studio Make Up by Nicha"
                          : "Make Up by Nicha Studio"
                        : `Home Service (${activeTicket.serviceAddress || "-"})`}
                    </p>
                    <p className="mt-1 font-mono text-xs text-muted tabular-nums">
                      {formatDuration(activeTicket.totalDurationMinutes, locale)}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <p className="font-mono text-xs uppercase tracking-[0.1em] text-muted">
                    {locale === "id" ? "Riwayat Status Tiket" : "Ticket Timeline"}
                  </p>
                  <ol className="mt-3 space-y-2.5 text-sm">
                    {activeTicket.timeline.map((step, index) => (
                      <li key={`${step.createdAt}-${index}`} className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent"
                        />
                        <div>
                          <p className="font-medium text-ink">
                            {getStatusBadgeLabel(step.status, locale)}
                          </p>
                          <p className="text-xs text-muted">{step.note}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-hairline pt-5">
                  {activeTicket.status === "PENDING_PAYMENT" ? (
                    <button
                      type="button"
                      disabled={confirmingPayment}
                      onClick={handleConfirmPayment}
                      className="inline-flex h-10 items-center rounded-full bg-accent px-5 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-60"
                    >
                      {confirmingPayment
                        ? locale === "id"
                          ? "Mengirim Konfirmasi..."
                          : "Submitting..."
                        : locale === "id"
                          ? "Konfirmasi Sudah Transfer"
                          : "Confirm Transfer Sent"}
                    </button>
                  ) : null}

                  <a
                    href={`${site.whatsappHref}?text=${encodeURIComponent(
                      `Halo Nicha, konfirmasi tiket ${activeTicket.code} atas nama ${activeTicket.customerName}`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center rounded-full border border-ink/25 px-5 text-xs font-medium text-ink transition-colors hover:border-ink"
                  >
                    WhatsApp {site.whatsappDisplay}
                  </a>
                </div>
              </div>
            ) : (
              <div className="border border-dashed border-hairline bg-surface/65 p-6 text-sm text-muted">
                {lookupFeedback || dict.trackShell.phaseNotice}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
