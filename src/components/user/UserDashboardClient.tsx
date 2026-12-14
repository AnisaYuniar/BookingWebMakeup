"use client";

import { usePageTransition } from "@/components/transitions/context";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import Link from "@/components/transitions/TransitionLink";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bank,
  CalendarCheck,
  Check,
  Clock,
  ClockCounterClockwise,
  Copy,
  House,
  ListChecks,
  MapPin,
  ShieldCheck,
  ShoppingBagOpen,
  Ticket,
  WarningCircle,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { formatIdr } from "@/lib/format";
import { useLocale } from "@/lib/i18n/context";
import { useCart } from "@/lib/cart/cart-store";
import {
  servicePackages,
  type ServicePackageData,
} from "@/data/packages";
import type { UserProfile } from "@/lib/auth/session";
import type { PaymentScheme } from "@/lib/booking/payment-scheme";
import {
  PanelSideNavShell,
  type PanelNavItem,
  type PanelSecondaryLink,
} from "@/components/panel/PanelSideNavShell";
import { TicketProgressCard } from "@/components/user/TicketProgressCard";
import { DashboardPackagesView } from "@/components/user/DashboardPackagesView";
import {
  formatWibTimeRange,
  getTicketProgressState,
} from "@/lib/panel/panel-helpers";

export type UserOrderView = {
  id: string;
  trackingCode: string;
  status: string;
  serviceLocation: "STUDIO" | "HOME_SERVICE";
  serviceAddress: string | null;
  slotStart: string;
  slotEnd: string;
  totalAmountIdr: number;
  paymentScheme: PaymentScheme;
  payableNowIdr: number;
  remainingIdr: number;
  skinNotes: string | null;
  expiresAt: string;
  createdAt: string;
  items: {
    id: string;
    packageId: string;
    nameId: string;
    nameEn: string;
    quantity: number;
    unitPriceIdr: number;
    unitDurationMinutes: number;
  }[];
  proofs: {
    id: string;
    bankSenderName: string;
    referenceNumber: string | null;
    reviewStatus: string;
    adminNote: string | null;
    uploadedAt: string;
    reviewedAt: string | null;
    signedUrl: string | null;
  }[];
  history: {
    id: string;
    toStatus: string;
    note: string | null;
    createdAt: string;
  }[];
};

export type PaymentMethodInfo = {
  id: string;
  code: string;
  nameId: string;
  nameEn: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  instructionsId: string;
  instructionsEn: string;
};

type DashboardView = "overview" | "packages" | "bookings" | "history" | "billing";
type BookingFilterTab = "ALL" | "ACTION" | "ACTIVE";
type HistoryFilterTab = "ALL" | "COMPLETED" | "CLOSED";

const VALID_VIEWS = new Set<DashboardView>([
  "overview",
  "packages",
  "bookings",
  "history",
  "billing",
]);

function readViewFromLocation(): DashboardView {
  if (typeof window === "undefined") return "overview";
  const param = new URLSearchParams(window.location.search).get("view");
  if (param && VALID_VIEWS.has(param as DashboardView)) {
    return param as DashboardView;
  }
  return "overview";
}

function subscribeView(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function pushDashboardView(nextView: DashboardView) {
  if (typeof window === "undefined") return;
  const targetUrl =
    nextView === "overview" ? "/dashboard" : `/dashboard?view=${nextView}`;
  if (window.location.pathname + window.location.search !== targetUrl) {
    window.history.pushState({ view: nextView }, "", targetUrl);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }
}

const STATUS_BADGE: Record<string, { id: string; en: string; cls: string }> = {
  PENDING_PAYMENT: {
    id: "Menunggu Pembayaran",
    en: "Pending Payment",
    cls: "border-ink/25 bg-surface text-ink",
  },
  WAITING_VERIFICATION: {
    id: "Menunggu Verifikasi",
    en: "Waiting Verification",
    cls: "border-accent/40 bg-blush text-ink",
  },
  PAYMENT_REJECTED: {
    id: "Bukti Ditolak",
    en: "Payment Rejected",
    cls: "border-accent bg-accent/15 text-accent",
  },
  VERIFIED_PAID: {
    id: "Terkonfirmasi / Lunas",
    en: "Verified & Paid",
    cls: "border-ink/30 bg-elevated text-ink",
  },
  COMPLETED: {
    id: "Selesai",
    en: "Completed",
    cls: "border-hairline bg-surface/60 text-muted",
  },
  CANCELLED: {
    id: "Dibatalkan",
    en: "Cancelled",
    cls: "border-hairline bg-surface/60 text-muted",
  },
  EXPIRED: {
    id: "Kedaluwarsa",
    en: "Expired",
    cls: "border-hairline bg-surface/60 text-muted",
  },
};

function formatDateTimeWib(iso: string, locale: "id" | "en") {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

export function UserDashboardClient({
  profile,
  orders,
  paymentMethods,
  packages = servicePackages,
}: {
  profile: UserProfile;
  orders: UserOrderView[];
  paymentMethods: PaymentMethodInfo[];
  packages?: ServicePackageData[];
}) {
  const router = useRouter();
  const { navigate } = usePageTransition();
  const { locale } = useLocale();
  const { summary: cartSummary } = useCart();
  const id = locale === "id";

  const activeView = useSyncExternalStore<DashboardView>(
    subscribeView,
    readViewFromLocation,
    () => "overview",
  );

  const [bookingFilter, setBookingFilter] = useState<BookingFilterTab>("ALL");
  const [historyFilter, setHistoryFilter] = useState<HistoryFilterTab>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeOrders = useMemo(
    () =>
      orders.filter((o) =>
        [
          "PENDING_PAYMENT",
          "PAYMENT_REJECTED",
          "WAITING_VERIFICATION",
          "VERIFIED_PAID",
        ].includes(o.status),
      ),
    [orders],
  );

  const actionNeededOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status === "PENDING_PAYMENT" || o.status === "PAYMENT_REJECTED",
      ),
    [orders],
  );

  const waitingOrders = useMemo(
    () => orders.filter((o) => o.status === "WAITING_VERIFICATION"),
    [orders],
  );

  const confirmedOrders = useMemo(
    () => orders.filter((o) => o.status === "VERIFIED_PAID"),
    [orders],
  );

  const historyOrders = useMemo(
    () =>
      orders.filter((o) =>
        ["COMPLETED", "CANCELLED", "EXPIRED"].includes(o.status),
      ),
    [orders],
  );

  const nextConfirmedSession = useMemo(() => {
    const sorted = [...confirmedOrders].sort(
      (a, b) => Date.parse(a.slotStart) - Date.parse(b.slotStart),
    );
    return sorted[0] ?? null;
  }, [confirmedOrders]);

  const filteredBookings = useMemo(() => {
    if (bookingFilter === "ACTION") {
      return actionNeededOrders;
    }
    if (bookingFilter === "ACTIVE") {
      return orders.filter(
        (o) =>
          o.status === "WAITING_VERIFICATION" || o.status === "VERIFIED_PAID",
      );
    }
    return activeOrders.length > 0 ? activeOrders : orders;
  }, [bookingFilter, actionNeededOrders, orders, activeOrders]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === "COMPLETED") {
      return historyOrders.filter((o) => o.status === "COMPLETED");
    }
    if (historyFilter === "CLOSED") {
      return historyOrders.filter(
        (o) => o.status === "CANCELLED" || o.status === "EXPIRED",
      );
    }
    return historyOrders;
  }, [historyFilter, historyOrders]);

  const handleSignOut = async () => {
    const { createClient } = await import("@/utils/supabase/client");
    const supabase = createClient();
    await supabase.auth.signOut();
    await navigate("/login");
    router.refresh();
  };

  const handleCopyAccount = async (pmId: string, accountNumber: string) => {
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopiedId(pmId);
      setTimeout(() => {
        setCopiedId((prev) => (prev === pmId ? null : prev));
      }, 2200);
    } catch {
      // Ignore clipboard failures in restricted browsers
    }
  };

  const navItems: PanelNavItem[] = [
    {
      id: "overview",
      label: id ? "Ringkasan & Progres" : "Overview & Progress",
      href: "/dashboard",
      icon: <ListChecks size={20} />,
      active: activeView === "overview",
      badge: activeOrders.length > 0 ? activeOrders.length : undefined,
      onClick: (e) => {
        e.preventDefault();
        pushDashboardView("overview");
      },
    },
    {
      id: "bookings",
      label: id ? "Booking Saya" : "My Bookings",
      href: "/dashboard?view=bookings",
      icon: <Ticket size={20} />,
      active: activeView === "bookings",
      badge:
        actionNeededOrders.length > 0 ? actionNeededOrders.length : undefined,
      onClick: (e) => {
        e.preventDefault();
        pushDashboardView("bookings");
      },
    },
    {
      id: "history",
      label: id ? "Riwayat" : "History",
      href: "/dashboard?view=history",
      icon: <ClockCounterClockwise size={20} />,
      active: activeView === "history",
      badge: historyOrders.length > 0 ? historyOrders.length : undefined,
      onClick: (e) => {
        e.preventDefault();
        pushDashboardView("history");
      },
    },
    {
      id: "billing",
      label: id ? "Rekening Pembayaran" : "Payment Accounts",
      href: "/dashboard?view=billing",
      icon: <Bank size={20} />,
      active: activeView === "billing",
      onClick: (e) => {
        e.preventDefault();
        pushDashboardView("billing");
      },
    },
  ];

  const secondaryLinks: PanelSecondaryLink[] = [
    {
      href: "/",
      label: id ? "Kembali ke Landing" : "Back to Landing",
      icon: <House size={18} />,
      testId: "dashboard-back-landing",
    },
    ...(profile.role === "ADMIN"
      ? [
          {
            href: "/admin",
            label: id ? "Buka Panel Admin" : "Open Admin Panel",
            icon: <ShieldCheck size={18} />,
          },
        ]
      : []),
  ];

  const mobileTitles: Record<DashboardView, string> = {
    overview: id ? "Progres Tiket" : "Progress",
    packages: id ? "Pilih Paket" : "Packages",
    bookings: id ? "Booking Saya" : "My Bookings",
    history: id ? "Riwayat" : "History",
    billing: id ? "Rekening & Profil" : "Billing & Profile",
  };

  return (
    <PanelSideNavShell
      brandHref="/"
      consoleLabel={id ? "Panel User" : "Client Console"}
      navAriaLabel={id ? "Panel Klien" : "Client Panel"}
      mobileTitle={mobileTitles[activeView]}
      profile={profile}
      items={navItems}
      primaryAction={{
        href: "/dashboard?view=packages",
        label: id ? "Pilih Paket & Book" : "Book Packages",
        icon: <ShoppingBagOpen size={20} />,
        active: activeView === "packages",
        badge: cartSummary.itemCount > 0 ? cartSummary.itemCount : undefined,
        testId: "dashboard-book-packages",
        onClick: (e) => {
          e.preventDefault();
          pushDashboardView("packages");
        },
      }}
      secondaryLinks={secondaryLinks}
      onSignOut={handleSignOut}
    >
      {/* VIEW 1: RINGKASAN & PROGRES TIKET */}
      {activeView === "overview" ? (
        <div className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
                {id ? "Dashboard Klien" : "Client Dashboard"}
              </p>
              <h1 className="mt-1.5 font-serif text-[clamp(1.85rem,1.3rem+1.8vw,2.75rem)] font-medium leading-tight tracking-[-0.02em] text-ink">
                {id
                  ? `Halo, ${profile.name}`
                  : `Welcome, ${profile.name}`}
              </h1>
              <p className="mt-1 text-sm text-muted">
                {id
                  ? "Pantau progres verifikasi tiket, batas hold pembayaran, dan jadwal riasan Anda."
                  : "Track your ticket verification progress, payment hold deadlines, and upcoming sessions."}
              </p>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <button
              type="button"
              onClick={() => {
                setBookingFilter("ALL");
                pushDashboardView("bookings");
              }}
              className="rounded-2xl border border-hairline bg-elevated p-5 text-left transition-colors hover:border-accent"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                {id ? "Tiket Aktif" : "Active Tickets"}
              </p>
              <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-ink">
                {activeOrders.length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setBookingFilter("ACTION");
                pushDashboardView("bookings");
              }}
              className={`rounded-2xl border p-5 text-left transition-colors ${
                actionNeededOrders.length > 0
                  ? "border-accent/40 bg-blush/55 hover:border-accent"
                  : "border-hairline bg-elevated hover:border-accent"
              }`}
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent">
                {id ? "Perlu Upload Bukti" : "Action Needed"}
              </p>
              <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-ink">
                {actionNeededOrders.length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setBookingFilter("ACTIVE");
                pushDashboardView("bookings");
              }}
              className="rounded-2xl border border-hairline bg-elevated p-5 text-left transition-colors hover:border-accent"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                {id ? "Menunggu Verifikasi" : "Awaiting Review"}
              </p>
              <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-ink">
                {waitingOrders.length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => pushDashboardView("history")}
              className="rounded-2xl border border-hairline bg-elevated p-5 text-left transition-colors hover:border-accent"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                {id ? "Terkonfirmasi / Selesai" : "Confirmed / Done"}
              </p>
              <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-ink">
                {confirmedOrders.length +
                  historyOrders.filter((o) => o.status === "COMPLETED").length}
              </p>
            </button>
          </div>

          {/* Upcoming Confirmed Session Highlight */}
          {nextConfirmedSession ? (
            <section className="rounded-2xl bg-ethos p-6 text-ethos-fg shadow-[0_14px_40px_rgba(92,17,30,0.16)]">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ethos-fg/85">
                    <CalendarCheck size={15} aria-hidden="true" />
                    <span>
                      {id ? "Jadwal Terdekat Terkonfirmasi" : "Next Confirmed Session"}
                    </span>
                  </p>
                  <h2 className="mt-2 font-serif text-2xl font-medium text-ethos-fg">
                    {nextConfirmedSession.trackingCode} &middot;{" "}
                    {formatWibTimeRange(
                      nextConfirmedSession.slotStart,
                      nextConfirmedSession.slotEnd,
                    )}
                  </h2>
                  <p className="mt-1 text-sm text-ethos-fg/90">
                    {formatDateTimeWib(nextConfirmedSession.slotStart, locale)} WIB
                    {" · "}
                    {nextConfirmedSession.serviceLocation === "HOME_SERVICE"
                      ? nextConfirmedSession.serviceAddress || "Home Service"
                      : "Studio Make Up by Nicha, Mojoroto, Kota Kediri"}
                  </p>
                </div>

                <Link
                  href="/find-me"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-ethos-fg/60 px-4 text-xs font-medium text-ethos-fg transition-colors hover:bg-ethos-fg hover:text-ethos"
                >
                  <MapPin size={14} aria-hidden="true" />
                  <span>{id ? "Lokasi Studio" : "Studio Location"}</span>
                </Link>
              </div>
            </section>
          ) : null}

          {/* Ticket Progress Trackers */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-medium text-ink">
                  {id ? "Progres Tiket Anda" : "Your Ticket Progress"}
                </h2>
                <p className="text-xs text-muted">
                  {id
                    ? "Setiap tahapan verifikasi dan jadwal booking diperbarui langsung oleh admin."
                    : "Each payment verification and scheduling milestone updates directly from admin."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBookingFilter("ALL");
                  pushDashboardView("bookings");
                }}
                className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.08em] text-accent hover:underline"
              >
                <span>{id ? "Kelola Booking" : "Manage Bookings"}</span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>

            {activeOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-hairline bg-elevated/70 p-8 text-center">
                <p className="text-sm text-muted">
                  {id
                    ? "Belum ada tiket aktif saat ini. Yuk amankan slot riasan Anda."
                    : "You have no active tickets right now. Reserve your next makeup slot anytime."}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => pushDashboardView("packages")}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-on-accent hover:bg-accent-hover"
                  >
                    <span>{id ? "Pilih Paket & Book" : "Browse & Book Packages"}</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                  {historyOrders.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => pushDashboardView("history")}
                      className="inline-flex h-10 items-center gap-2 rounded-full border border-hairline px-5 text-xs font-medium text-ink hover:border-accent hover:text-accent"
                    >
                      <span>{id ? "Lihat Riwayat" : "View History"}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {activeOrders.map((order) => {
                  const badge = STATUS_BADGE[order.status] ?? {
                    id: order.status,
                    en: order.status,
                    cls: "border-hairline bg-surface text-ink",
                  };
                  return (
                    <TicketProgressCard
                      key={order.id}
                      order={order}
                      locale={locale}
                      statusLabel={badge[locale]}
                      statusBadgeClass={badge.cls}
                      onOpenBookings={(filterToAction) => {
                        setBookingFilter(filterToAction ? "ACTION" : "ALL");
                        pushDashboardView("bookings");
                      }}
                    />
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {/* VIEW: LIST PAKET + CART ORDER & SUBTOTAL */}
      {activeView === "packages" ? (
        <DashboardPackagesView packages={packages} />
      ) : null}

      {/* VIEW 2: BOOKING SAYA (ACTIVE ORDERS + QRIS + UPLOAD BUKTI) */}
      {activeView === "bookings" ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
                {id ? "Manajemen Pesanan" : "Order Management"}
              </p>
              <h1 className="mt-1.5 font-serif text-[clamp(1.75rem,1.25rem+1.6vw,2.5rem)] font-medium leading-tight tracking-[-0.02em] text-ink">
                {id ? "Booking Saya" : "My Bookings"}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  [
                    "ALL",
                    id ? "Semua Aktif" : "All Active",
                    activeOrders.length || orders.length,
                  ],
                  [
                    "ACTION",
                    id ? "Perlu Upload" : "Action Needed",
                    actionNeededOrders.length,
                  ],
                  [
                    "ACTIVE",
                    id ? "Diproses / Lunas" : "In Review / Paid",
                    waitingOrders.length + confirmedOrders.length,
                  ],
                ] as const
              ).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setBookingFilter(key)}
                  className={`h-9 rounded-full border px-4 font-mono text-xs uppercase tracking-[0.06em] transition-colors ${
                    bookingFilter === key
                      ? "border-accent bg-accent text-on-accent"
                      : "border-hairline bg-elevated text-ink hover:border-ink/40"
                  }`}
                >
                  {label} ({count})
                </button>
              ))}
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-hairline bg-elevated/60 p-8 text-center">
              <p className="text-sm text-muted">
                {id
                  ? "Belum ada pesanan pada kategori ini."
                  : "No bookings found in this filter."}
              </p>
              <button
                type="button"
                onClick={() => pushDashboardView("packages")}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-on-accent"
              >
                <span>{id ? "Pilih Paket & Book" : "Browse & Book Packages"}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredBookings.map((order) => {
                const badge = STATUS_BADGE[order.status] ?? {
                  id: order.status,
                  en: order.status,
                  cls: "border-hairline bg-surface text-ink",
                };
                const latestProof = order.proofs[0];
                const canUpload =
                  order.status === "PENDING_PAYMENT" ||
                  order.status === "PAYMENT_REJECTED";
                const progress = getTicketProgressState(order.status);

                return (
                  <article
                    key={order.id}
                    className="rounded-2xl border border-hairline bg-elevated p-5 md:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
                      <div>
                        <p className="font-mono text-base font-semibold tracking-[0.06em] text-ink">
                          {order.trackingCode}
                        </p>
                        <p className="mt-1 font-mono text-xs tabular-nums text-muted">
                          {formatDateTimeWib(order.slotStart, locale)} WIB &middot;{" "}
                          {order.serviceLocation === "HOME_SERVICE"
                            ? "Home Service"
                            : "Studio"}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <div className="flex flex-wrap gap-1.5 sm:justify-end">
                          <span className="inline-flex rounded-full border border-hairline bg-surface px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.05em] text-ink">
                            {order.paymentScheme === "DP_50"
                              ? "DP 50%"
                              : "FULL 100%"}
                          </span>
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] ${badge.cls}`}
                          >
                            {badge[locale]}
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-ink">
                          {formatIdr(order.payableNowIdr)}
                        </p>
                        {order.remainingIdr > 0 ? (
                          <p className="font-mono text-[11px] tabular-nums text-muted">
                            {id ? "Sisa:" : "Bal:"} {formatIdr(order.remainingIdr)}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {/* Compact Progress Bar */}
                    <div className="mt-3 flex items-center gap-3">
                      <div
                        aria-hidden="true"
                        className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface"
                      >
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${progress.percent}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] tabular-nums text-muted">
                        {progress.percent}%
                      </span>
                    </div>

                    <ul className="mt-3 space-y-1 text-sm text-ink">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-4">
                          <span>
                            {item.quantity}x {id ? item.nameId : item.nameEn}
                          </span>
                          <span className="font-mono text-xs tabular-nums text-muted">
                            {formatIdr(item.unitPriceIdr * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.serviceAddress ? (
                      <p className="mt-3 text-xs text-muted">
                        {id ? "Alamat:" : "Address:"} {order.serviceAddress}
                      </p>
                    ) : null}

                    {order.status === "PENDING_PAYMENT" ? (
                      <p className="mt-3 flex items-center gap-2 font-mono text-xs text-muted">
                        <Clock size={14} aria-hidden="true" />
                        <span>
                          {id ? "Batas hold slot:" : "Hold expires:"}{" "}
                          {formatDateTimeWib(order.expiresAt, locale)} WIB
                        </span>
                      </p>
                    ) : null}

                    {order.status === "PAYMENT_REJECTED" &&
                    latestProof?.adminNote ? (
                      <div className="mt-3 flex items-start gap-2 rounded-xl border border-accent bg-accent/10 p-3 text-xs text-ink">
                        <WarningCircle
                          size={16}
                          className="mt-0.5 shrink-0 text-accent"
                        />
                        <div>
                          <p className="font-semibold">
                            {id
                              ? "Alasan Penolakan Admin:"
                              : "Admin Rejection Note:"}
                          </p>
                          <p className="mt-0.5">{latestProof.adminNote}</p>
                        </div>
                      </div>
                    ) : null}

                    {latestProof?.signedUrl ? (
                      <div className="mt-3 flex items-center gap-3 rounded-xl border border-hairline bg-surface/40 p-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={latestProof.signedUrl}
                          alt={`Bukti ${order.trackingCode}`}
                          className="h-14 w-14 shrink-0 rounded-lg border border-hairline object-cover"
                        />
                        <div className="min-w-0 text-xs">
                          <p className="font-medium text-ink">
                            {latestProof.bankSenderName}
                          </p>
                          <p className="font-mono text-[11px] text-muted">
                            {latestProof.reviewStatus} &middot;{" "}
                            {formatDateTimeWib(latestProof.uploadedAt, locale)}
                          </p>
                        </div>
                      </div>
                    ) : null}

                    {canUpload ? (
                      <Link href={`/dashboard/payment/${encodeURIComponent(order.trackingCode)}`} className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-on-accent">
                        {id ? "Buka Pembayaran" : "Open Payment"}<ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* VIEW 3: RIWAYAT (COMPLETED / CANCELLED / EXPIRED) */}
      {activeView === "history" ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
                {id ? "Arsip Klien" : "Client Archive"}
              </p>
              <h1 className="mt-1.5 font-serif text-[clamp(1.75rem,1.25rem+1.6vw,2.5rem)] font-medium leading-tight tracking-[-0.02em] text-ink">
                {id ? "Riwayat Pesanan" : "Booking History"}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ["ALL", id ? "Semua" : "All", historyOrders.length],
                  [
                    "COMPLETED",
                    id ? "Selesai" : "Completed",
                    historyOrders.filter((o) => o.status === "COMPLETED").length,
                  ],
                  [
                    "CLOSED",
                    id ? "Batal / Kedaluwarsa" : "Cancelled / Expired",
                    historyOrders.filter(
                      (o) => o.status === "CANCELLED" || o.status === "EXPIRED",
                    ).length,
                  ],
                ] as const
              ).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setHistoryFilter(key)}
                  className={`h-9 rounded-full border px-4 font-mono text-xs uppercase tracking-[0.06em] transition-colors ${
                    historyFilter === key
                      ? "border-accent bg-accent text-on-accent"
                      : "border-hairline bg-elevated text-ink hover:border-ink/40"
                  }`}
                >
                  {label} ({count})
                </button>
              ))}
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-hairline bg-elevated/60 p-8 text-center">
              <p className="text-sm text-muted">
                {id
                  ? "Belum ada riwayat pesanan yang selesai atau dibatalkan."
                  : "No completed or closed bookings yet."}
              </p>
              <button
                type="button"
                onClick={() => pushDashboardView("packages")}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-on-accent"
              >
                <span>{id ? "Pilih Paket Layanan" : "Browse Packages"}</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredHistory.map((order) => {
                const badge = STATUS_BADGE[order.status] ?? {
                  id: order.status,
                  en: order.status,
                  cls: "border-hairline bg-surface text-ink",
                };
                return (
                  <article
                    key={order.id}
                    className="rounded-2xl border border-hairline bg-elevated p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3">
                      <div>
                        <p className="font-mono text-base font-semibold tracking-[0.06em] text-ink">
                          {order.trackingCode}
                        </p>
                        <p className="mt-1 font-mono text-xs text-muted">
                          {formatDateTimeWib(order.slotStart, locale)} WIB &middot;{" "}
                          {order.serviceLocation === "HOME_SERVICE"
                            ? "Home Service"
                            : "Studio"}
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] ${badge.cls}`}
                        >
                          {badge[locale]}
                        </span>
                        <p className="mt-2 font-mono text-sm font-medium tabular-nums text-ink">
                          {formatIdr(order.totalAmountIdr)}
                        </p>
                      </div>
                    </div>

                    <ul className="mt-3 space-y-1 text-sm text-ink">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-4">
                          <span>
                            {item.quantity}x {id ? item.nameId : item.nameEn}
                          </span>
                          <span className="font-mono text-xs tabular-nums text-muted">
                            {formatIdr(item.unitPriceIdr * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.history.length > 0 ? (
                      <ol className="mt-4 space-y-1.5 border-t border-hairline pt-3 text-xs text-muted">
                        {order.history.map((entry) => (
                          <li
                            key={entry.id}
                            className="flex flex-wrap items-baseline justify-between gap-2"
                          >
                            <span>
                              <strong className="font-mono text-[11px] text-ink">
                                {entry.toStatus}
                              </strong>
                              {entry.note ? ` - ${entry.note}` : ""}
                            </span>
                            <span className="font-mono text-[11px]">
                              {formatDateTimeWib(entry.createdAt, locale)}
                            </span>
                          </li>
                        ))}
                      </ol>
                    ) : null}

                    <div className="mt-4 flex justify-end border-t border-hairline pt-3">
                      <button
                        type="button"
                        onClick={() => pushDashboardView("packages")}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline px-4 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                      >
                        <span>{id ? "Pesan Lagi" : "Book Again"}</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* VIEW 4: REKENING PEMBAYARAN & PROFIL */}
      {activeView === "billing" ? (
        <div className="space-y-8">
          <div className="border-b border-hairline pb-5">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
              {id ? "Pembayaran & Akun" : "Billing & Account"}
            </p>
            <h1 className="mt-1.5 font-serif text-[clamp(1.75rem,1.25rem+1.6vw,2.5rem)] font-medium leading-tight tracking-[-0.02em] text-ink">
              {id ? "Rekening Pembayaran Resmi" : "Official Payment Accounts"}
            </h1>
          </div>

          <div className="grid gap-6 xl:grid-cols-12">
            <section className="space-y-4 xl:col-span-7">
              {paymentMethods.length === 0 ? (
                <div className="rounded-2xl border border-hairline bg-elevated p-6 text-sm text-muted">
                  {id
                    ? "Belum ada rekening pembayaran aktif yang dikonfigurasi."
                    : "No active payment accounts configured."}
                </div>
              ) : (
                paymentMethods.map((pm) => (
                  <div
                    key={pm.id}
                    className="rounded-2xl border border-hairline bg-elevated p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent">
                          {pm.bankName}
                        </p>
                        <h2 className="mt-1 text-base font-medium text-ink">
                          {id ? pm.nameId : pm.nameEn}
                        </h2>
                        <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-ink">
                          {pm.accountNumber}
                        </p>
                        <p className="text-xs text-muted">
                          a.n. {pm.accountHolder}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleCopyAccount(pm.id, pm.accountNumber)
                        }
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline bg-ground px-3.5 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                      >
                        {copiedId === pm.id ? (
                          <>
                            <Check size={14} aria-hidden="true" />
                            <span>{id ? "Tersalin" : "Copied"}</span>
                          </>
                        ) : (
                          <>
                            <Copy size={14} aria-hidden="true" />
                            <span>{id ? "Salin Nomor" : "Copy Number"}</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="mt-3 border-t border-hairline pt-3 text-xs leading-relaxed text-muted">
                      {id ? pm.instructionsId : pm.instructionsEn}
                    </p>
                  </div>
                ))
              )}
            </section>

            <aside className="space-y-4 xl:col-span-5">
              <div className="rounded-2xl border border-hairline bg-elevated p-5">
                <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
                  {id ? "Profil Akun Klien" : "Client Profile"}
                </h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div>
                    <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      {id ? "Nama" : "Name"}
                    </dt>
                    <dd className="mt-0.5 font-medium text-ink">
                      {profile.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      Email
                    </dt>
                    <dd className="mt-0.5 font-mono text-xs text-ink">
                      {profile.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      {id ? "Total Reservasi" : "Total Bookings"}
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm tabular-nums text-ink">
                      {orders.length}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-hairline bg-surface/70 p-5">
                <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-ink">
                  {id ? "Bantuan & Lokasi Studio" : "Support & Studio Location"}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  Kedung Sentul RT 1 RW 4, Bujel, Kec. Mojoroto, Kota Kediri,
                  Jawa Timur 64119.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href="https://wa.me/6285880001993"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-xs font-medium text-on-accent hover:bg-accent-hover"
                  >
                    <WhatsappLogo size={15} aria-hidden="true" />
                    <span>WhatsApp Admin</span>
                  </a>
                  <Link
                    href="/find-me"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline bg-ground px-4 text-xs font-medium text-ink hover:border-accent hover:text-accent"
                  >
                    <MapPin size={14} aria-hidden="true" />
                    <span>{id ? "Buka Peta" : "Open Map"}</span>
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      ) : null}
    </PanelSideNavShell>
  );
}
