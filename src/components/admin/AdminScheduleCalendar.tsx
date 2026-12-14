"use client";

import React, { useMemo, useState } from "react";
import Link from "@/components/transitions/TransitionLink";
import {
  ArrowRight,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  Clock,
  MapPin,
  Prohibit,
  Users,
} from "@phosphor-icons/react";
import { useLocale } from "@/lib/i18n/context";
import { formatIdr } from "@/lib/format";
import {
  buildMonthCalendarDays,
  formatWibFullDate,
  formatWibTimeRange,
  type CalendarBlockedRange,
  type CalendarSessionEntry,
  type CalendarWorkingDay,
} from "@/lib/panel/panel-helpers";

const WEEKDAYS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const WEEKDAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const SESSION_STATUS: Record<string, { id: string; en: string; cls: string }> =
  {
    PENDING_PAYMENT: {
      id: "Menunggu Bayar",
      en: "Pending",
      cls: "border-ink/25 bg-surface text-ink",
    },
    WAITING_VERIFICATION: {
      id: "Perlu Verifikasi",
      en: "Awaiting Review",
      cls: "border-accent/40 bg-blush text-ink",
    },
    PAYMENT_REJECTED: {
      id: "Bukti Ditolak",
      en: "Rejected",
      cls: "border-accent bg-accent/15 text-accent",
    },
    VERIFIED_PAID: {
      id: "Terkonfirmasi",
      en: "Confirmed",
      cls: "border-accent/30 bg-ethos text-ethos-fg",
    },
    COMPLETED: {
      id: "Selesai",
      en: "Completed",
      cls: "border-hairline bg-surface text-muted",
    },
    CANCELLED: {
      id: "Dibatalkan",
      en: "Cancelled",
      cls: "border-hairline bg-surface text-muted",
    },
    EXPIRED: {
      id: "Kedaluwarsa",
      en: "Expired",
      cls: "border-hairline bg-surface text-muted",
    },
  };

export function AdminScheduleCalendar({
  todayKey,
  sessions,
  schedules,
  blockedWindows,
}: {
  todayKey: string;
  sessions: CalendarSessionEntry[];
  schedules: CalendarWorkingDay[];
  blockedWindows: CalendarBlockedRange[];
}) {
  const { locale } = useLocale();
  const id = locale === "id";

  const [initialYear, initialMonth] = todayKey.split("-").map(Number);
  const [viewYear, setViewYear] = useState(initialYear || 2026);
  const [viewMonth, setViewMonth] = useState((initialMonth || 1) - 1);
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const cells = useMemo(
    () =>
      buildMonthCalendarDays(
        viewYear,
        viewMonth,
        sessions,
        schedules,
        blockedWindows,
        todayKey,
      ),
    [viewYear, viewMonth, sessions, schedules, blockedWindows, todayKey],
  );

  const selectedCell = useMemo(
    () =>
      cells.find((c) => c.dateKey === selectedDate) ??
      cells.find((c) => c.isToday) ??
      cells.find((c) => c.isCurrentMonth) ??
      cells[0],
    [cells, selectedDate],
  );

  const monthTitle = useMemo(() => {
    const d = new Date(Date.UTC(viewYear, viewMonth, 15));
    return new Intl.DateTimeFormat(id ? "id-ID" : "en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(d);
  }, [viewYear, viewMonth, id]);

  const monthSessionCount = useMemo(
    () =>
      cells
        .filter((c) => c.isCurrentMonth)
        .reduce((sum, c) => sum + c.confirmedCount + c.waitingCount, 0),
    [cells],
  );

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const [y, m] = todayKey.split("-").map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonth(m - 1);
    }
    setSelectedDate(todayKey);
  };

  const weekdays = id ? WEEKDAYS_ID : WEEKDAYS_EN;
  const quotaPct = selectedCell
    ? Math.min(
        100,
        Math.round((selectedCell.bookedPeople / selectedCell.quotaLimit) * 100),
      )
    : 0;

  return (
    <section
      aria-label={id ? "Kalender Jadwal Studio" : "Studio Schedule Calendar"}
      data-testid="admin-schedule-calendar"
      className="grid gap-6 xl:grid-cols-12"
    >
      {/* Left: Interactive Monthly Calendar Grid */}
      <div className="rounded-2xl border border-hairline bg-elevated p-4 sm:p-6 xl:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
              {id ? "Kalender Jadwal" : "Schedule Calendar"}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-medium capitalize text-ink">
              {monthTitle}
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-muted">
              {monthSessionCount}{" "}
              {id ? "sesi aktif bulan ini" : "active sessions this month"}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goToday}
              className="h-9 rounded-full border border-hairline bg-ground px-3.5 font-mono text-[11px] uppercase tracking-[0.08em] text-ink transition-colors hover:border-accent hover:text-accent"
            >
              {id ? "Hari Ini" : "Today"}
            </button>
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label={id ? "Bulan sebelumnya" : "Previous month"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-ground text-ink transition-colors hover:border-accent hover:text-accent"
            >
              <CaretLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label={id ? "Bulan berikutnya" : "Next month"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-ground text-ink transition-colors hover:border-accent hover:text-accent"
            >
              <CaretRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="mt-4 grid grid-cols-7 gap-1 text-center sm:gap-2">
          {weekdays.map((day) => (
            <div
              key={day}
              className="py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted sm:text-[11px]"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Date Cells */}
        <div className="mt-1.5 grid grid-cols-7 gap-1 sm:gap-2">
          {cells.map((cell) => {
            const isSelected = selectedCell?.dateKey === cell.dateKey;
            const hasBlock =
              cell.isStudioClosed || cell.blockedReasons.length > 0;

            let cellTone =
              "border border-hairline bg-ground/70 text-ink hover:border-accent/60";
            if (!cell.isCurrentMonth) {
              cellTone =
                "border border-transparent bg-surface/35 text-muted hover:bg-surface/70";
            } else if (hasBlock && cell.bookedPeople === 0) {
              cellTone =
                "border border-dashed border-hairline bg-surface/65 text-ink/80 hover:border-accent/50";
            }
            if (cell.isToday && !isSelected) {
              cellTone =
                "border-2 border-accent bg-blush/35 text-ink hover:bg-blush/55";
            }
            if (isSelected) {
              cellTone =
                "border border-accent bg-accent text-on-accent shadow-[0_8px_20px_rgba(125,24,42,0.22)]";
            }

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => {
                  setSelectedDate(cell.dateKey);
                  if (!cell.isCurrentMonth) {
                    const [y, m] = cell.dateKey.split("-").map(Number);
                    if (y && m) {
                      setViewYear(y);
                      setViewMonth(m - 1);
                    }
                  }
                }}
                aria-pressed={isSelected}
                title={formatWibFullDate(cell.dateKey, locale)}
                className={`flex min-h-[58px] flex-col justify-between rounded-xl p-1.5 text-left transition-all sm:min-h-[76px] sm:p-2 ${cellTone}`}
              >
                <div className="flex w-full items-start justify-between gap-1">
                  <span className="font-mono text-xs font-semibold tabular-nums sm:text-sm">
                    {cell.dayNumber}
                    <span className="sr-only">
                      {" "}
                      ({formatWibFullDate(cell.dateKey, locale)})
                    </span>
                  </span>
                  {cell.bookedPeople > 0 ? (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] font-semibold leading-none tabular-nums sm:text-[10px] ${
                        isSelected
                          ? "bg-on-accent/25 text-on-accent"
                          : cell.isFull
                            ? "bg-accent text-on-accent"
                            : "bg-blush text-accent"
                      }`}
                    >
                      {cell.bookedPeople}/{cell.quotaLimit}
                    </span>
                  ) : null}
                </div>

                {/* Status Indicator Dots */}
                <div className="flex flex-wrap items-center gap-1 pt-1">
                  {cell.confirmedCount > 0 ? (
                    <span
                      title={id ? "Sesi terkonfirmasi" : "Confirmed session"}
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected ? "bg-on-accent" : "bg-accent"
                      }`}
                    />
                  ) : null}
                  {cell.waitingCount > 0 ? (
                    <span
                      title={
                        id ? "Menunggu verifikasi/bayar" : "Pending/review"
                      }
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected ? "bg-on-accent/70" : "bg-ink/50"
                      }`}
                    />
                  ) : null}
                  {hasBlock ? (
                    <span
                      title={id ? "Tutup / Diblokir" : "Closed / Blocked"}
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected
                          ? "bg-on-accent/50"
                          : "border border-muted bg-transparent"
                      }`}
                    />
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>

        {/* Compact Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-hairline pt-3 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent" />
            <span>{id ? "Terkonfirmasi" : "Confirmed"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-ink/50" />
            <span>{id ? "Menunggu Bayar / Verifikasi" : "Pending / Review"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded-full bg-blush px-1.5 py-0.5 font-mono text-[9px] font-semibold text-accent">
              x/5
            </span>
            <span>{id ? "Kuota Harian" : "Daily Quota"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full border border-muted" />
            <span>{id ? "Libur / Diblokir" : "Closed / Blocked"}</span>
          </span>
        </div>
      </div>

      {/* Right: Selected Date Session Agenda */}
      <div className="flex flex-col justify-between rounded-2xl border border-hairline bg-elevated p-5 xl:col-span-5">
        <div>
          <div className="border-b border-hairline pb-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
              {id ? "Agenda Tanggal Terpilih" : "Selected Date Agenda"}
            </p>
            <h3 className="mt-1 font-serif text-xl font-medium text-ink">
              {selectedCell
                ? formatWibFullDate(selectedCell.dateKey, locale)
                : "-"}
            </h3>

            {/* Daily Quota Bar */}
            {selectedCell ? (
              <div className="mt-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-muted">
                    <Users size={13} aria-hidden="true" />
                    <span>{id ? "Kuota Terisi" : "Daily Capacity"}</span>
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-ink">
                    {selectedCell.bookedPeople} / {selectedCell.quotaLimit}{" "}
                    {id ? "orang" : "people"}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface"
                >
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-300"
                    style={{ width: `${quotaPct}%` }}
                  />
                </div>
              </div>
            ) : null}
          </div>

          {/* Closed or Blocked Alert */}
          {selectedCell &&
          (selectedCell.isStudioClosed ||
            selectedCell.blockedReasons.length > 0) ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-accent/40 bg-blush/55 p-3 text-xs text-ink">
              <Prohibit
                size={16}
                className="mt-0.5 shrink-0 text-accent"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">
                  {selectedCell.isStudioClosed
                    ? id
                      ? "Studio dijadwalkan tutup pada hari ini."
                      : "Studio is marked closed on this weekday."
                    : id
                      ? "Rentang tanggal ini memiliki blokir jadwal:"
                      : "Blocked window active on this date:"}
                </p>
                {selectedCell.blockedReasons.length > 0 ? (
                  <p className="mt-0.5 text-muted">
                    {selectedCell.blockedReasons.join(" · ")}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Chronological Sessions List */}
          <div className="mt-4">
            {!selectedCell || selectedCell.sessions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-hairline bg-surface/50 px-4 py-8 text-center">
                <CalendarBlank
                  size={24}
                  className="mx-auto text-muted"
                  aria-hidden="true"
                />
                <p className="mt-2 text-sm text-muted">
                  {id
                    ? "Belum ada sesi terjadwal pada tanggal ini."
                    : "No sessions scheduled on this date."}
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {selectedCell.sessions.map((session) => {
                  const statusMeta = SESSION_STATUS[session.status] ?? {
                    id: session.status,
                    en: session.status,
                    cls: "border-hairline bg-surface text-ink",
                  };

                  return (
                    <li
                      key={session.id}
                      className="rounded-xl border border-hairline bg-ground/80 p-3.5 transition-colors hover:border-accent/50"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums text-accent">
                          <Clock size={13} aria-hidden="true" />
                          <span>
                            {formatWibTimeRange(
                              session.slotStart,
                              session.slotEnd,
                            )}
                          </span>
                        </span>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] ${statusMeta.cls}`}
                        >
                          {statusMeta[locale]}
                        </span>
                      </div>

                      <div className="mt-2 flex items-baseline justify-between gap-2">
                        <p className="text-sm font-medium text-ink">
                          {session.customerName}
                        </p>
                        <span className="font-mono text-xs tabular-nums text-ink">
                          {formatIdr(session.totalAmountIdr)}
                        </span>
                      </div>

                      <p className="mt-0.5 text-xs text-muted">
                        {session.packageSummary}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-mono text-muted">
                          <span>{session.trackingCode}</span>
                          <span>&middot;</span>
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin size={11} aria-hidden="true" />
                            {session.serviceLocation === "HOME_SERVICE"
                              ? "Home"
                              : "Studio"}
                          </span>
                          <span>&middot;</span>
                          <span>
                            {session.paymentScheme === "DP_50"
                              ? "DP 50%"
                              : "FULL"}
                          </span>
                        </span>

                        <Link
                          href={`/admin/orders?q=${encodeURIComponent(session.trackingCode)}`}
                          className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                        >
                          <span>{id ? "Kelola Order" : "Manage"}</span>
                          <ArrowRight size={12} aria-hidden="true" />
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-hairline pt-4">
          <Link
            href="/admin/schedule"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink transition-colors hover:text-accent"
          >
            <CalendarBlank size={14} aria-hidden="true" />
            <span>
              {id ? "Atur Jam & Blokir Tanggal" : "Manage Hours & Blocks"}
            </span>
            <ArrowRight size={12} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
