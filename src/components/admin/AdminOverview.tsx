"use client";

import Link from "@/components/transitions/TransitionLink";
import { ArrowRight, CalendarBlank } from "@phosphor-icons/react";
import { useLocale } from "@/lib/i18n/context";
import { formatIdr } from "@/lib/format";
import { AdminScheduleCalendar } from "@/components/admin/AdminScheduleCalendar";
import type {
  CalendarBlockedRange,
  CalendarSessionEntry,
  CalendarWorkingDay,
} from "@/lib/panel/panel-helpers";

export type QueueEntry = {
  id: string;
  trackingCode: string;
  customerName: string;
  status: string;
  slotStart: string;
  totalAmountIdr: number;
};

const statusLabels: Record<string, { id: string; en: string }> = {
  WAITING_VERIFICATION: { id: "Perlu verifikasi", en: "Awaiting review" },
  PENDING_PAYMENT: { id: "Menunggu pembayaran", en: "Awaiting payment" },
  PAYMENT_REJECTED: { id: "Bukti ditolak", en: "Proof rejected" },
};

export function AdminOverview({
  todayKey,
  queue,
  waiting,
  pending,
  sessions,
  revenue,
  calendarSessions,
  schedules,
  blockedWindows,
}: {
  todayKey: string;
  queue: QueueEntry[];
  waiting: number;
  pending: number;
  sessions: number;
  revenue: number;
  calendarSessions: CalendarSessionEntry[];
  schedules: CalendarWorkingDay[];
  blockedWindows: CalendarBlockedRange[];
}) {
  const { locale } = useLocale();
  const id = locale === "id";
  const date = new Intl.DateTimeFormat(id ? "id-ID" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-hairline pb-5">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
          {id ? "Operasional Studio" : "Studio Operations"}
        </p>
        <h1 className="mt-1.5 font-serif text-[clamp(1.85rem,1.3rem+1.8vw,2.75rem)] font-medium leading-tight tracking-[-0.025em] text-ink">
          {id ? "Ringkasan Operasional Nicha" : "Nicha Studio Overview"}
        </h1>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          href="/admin/orders"
          className="group flex items-end justify-between gap-3 rounded-2xl bg-ethos p-5 text-ethos-fg transition-opacity hover:opacity-95"
        >
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ethos-fg">
              {id ? "Menunggu verifikasi" : "Awaiting review"}
            </p>
            <p className="mt-2 font-mono text-4xl font-medium tabular-nums">
              {waiting}
            </p>
          </div>
          <ArrowRight size={20} aria-hidden="true" />
        </Link>

        <Link
          href="/admin/schedule"
          className="flex items-end justify-between gap-3 rounded-2xl border border-hairline bg-elevated p-5 transition-colors hover:border-accent"
        >
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
              {id ? "Sesi hari ini" : "Today's sessions"}
            </p>
            <p className="mt-2 font-mono text-4xl font-medium tabular-nums text-ink">
              {sessions}
            </p>
          </div>
          <CalendarBlank
            size={20}
            className="text-accent"
            aria-hidden="true"
          />
        </Link>

        <div className="rounded-2xl border border-hairline bg-elevated p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
            {id ? "Menunggu pembayaran" : "Awaiting payment"}
          </p>
          <p className="mt-2 font-mono text-4xl font-medium tabular-nums text-ink">
            {pending}
          </p>
        </div>

        <div className="rounded-2xl border border-hairline bg-elevated p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
            {id ? "Pendapatan bulan ini" : "Revenue this month"}
          </p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-ink sm:text-3xl">
            {formatIdr(revenue)}
          </p>
        </div>
      </div>

      {/* Interactive Monthly Schedule Calendar + Selected Date Agenda */}
      <AdminScheduleCalendar
        todayKey={todayKey}
        sessions={calendarSessions}
        schedules={schedules}
        blockedWindows={blockedWindows}
      />

      {/* Actionable Order Queue */}
      <section className="rounded-2xl border border-hairline bg-elevated">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-4">
          <h2 className="font-serif text-xl font-medium tracking-tight text-ink">
            {id ? "Antrean Order" : "Order Queue"}
          </h2>
          <Link
            href="/admin/orders"
            className="inline-flex min-h-10 items-center gap-2 text-xs font-medium text-accent hover:underline"
          >
            <span>{id ? "Kelola semua antrean" : "Manage full queue"}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </header>
        {queue.length ? (
          <ul className="divide-y divide-hairline">
            {queue.map((order) => (
              <li
                key={order.id}
                className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-center"
              >
                <div>
                  <Link
                    href={`/admin/orders?q=${encodeURIComponent(order.trackingCode)}`}
                    className="font-medium text-ink transition-colors hover:text-accent"
                  >
                    {order.customerName}
                  </Link>
                  <p className="font-mono text-xs text-muted">
                    {order.trackingCode}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-ink">
                    {statusLabels[order.status]?.[locale] ?? order.status}
                  </p>
                  <time
                    dateTime={order.slotStart}
                    className="font-mono text-xs text-muted"
                  >
                    {date.format(new Date(order.slotStart))} WIB
                  </time>
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="font-mono text-sm tabular-nums text-ink">
                    {formatIdr(order.totalAmountIdr)}
                  </span>
                  <Link
                    href={`/admin/orders?q=${encodeURIComponent(order.trackingCode)}`}
                    aria-label={`${id ? "Buka" : "Open"} ${order.trackingCode}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-hairline text-ink transition-colors hover:border-accent hover:text-accent"
                  >
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-5 text-sm text-muted">
            {id ? "Antrean order kosong." : "The order queue is empty."}
          </p>
        )}
      </section>
    </div>
  );
}
