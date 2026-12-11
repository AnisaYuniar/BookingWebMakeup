"use client";

import React from "react";
import {
  ArrowRight,
  Check,
  Clock,
  MapPin,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { formatIdr } from "@/lib/format";
import {
  formatWibTimeRange,
  getTicketProgressState,
  type TicketStepState,
} from "@/lib/panel/panel-helpers";
import type { UserOrderView } from "@/components/user/UserDashboardClient";

function formatDateWib(iso: string, locale: "id" | "en") {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

function formatDateTimeShort(iso: string, locale: "id" | "en") {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

function stepCircleClass(state: TicketStepState): string {
  switch (state) {
    case "done":
      return "border-accent bg-accent text-on-accent";
    case "current":
      return "border-accent bg-blush text-accent ring-4 ring-accent/15";
    case "warning":
      return "border-accent bg-accent/15 text-accent ring-4 ring-accent/15";
    case "cancelled":
      return "border-hairline bg-surface text-muted";
    case "upcoming":
    default:
      return "border-hairline bg-ground text-muted";
  }
}

export function TicketProgressCard({
  order,
  locale,
  statusLabel,
  statusBadgeClass,
  onOpenBookings,
}: {
  order: UserOrderView;
  locale: "id" | "en";
  statusLabel: string;
  statusBadgeClass: string;
  onOpenBookings: (filterToAction: boolean) => void;
}) {
  const progress = getTicketProgressState(order.status);
  const latestProof = order.proofs[0];

  return (
    <article
      data-testid={`ticket-progress-${order.trackingCode}`}
      className="rounded-2xl border border-hairline bg-elevated p-5 shadow-[0_8px_28px_rgba(27,22,21,0.04)] md:p-6"
    >
      {/* Top Row: Code, Schedule, Badges & Price */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-mono text-base font-semibold tracking-[0.06em] text-ink">
              {order.trackingCode}
            </h3>
            <span className="inline-flex rounded-full border border-hairline bg-surface px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-ink">
              {order.paymentScheme === "DP_50" ? "DP 50%" : "FULL 100%"}
            </span>
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span className="font-mono tabular-nums text-ink">
              {formatDateWib(order.slotStart, locale)}
            </span>
            <span>&middot;</span>
            <span className="font-mono tabular-nums">
              {formatWibTimeRange(order.slotStart, order.slotEnd)}
            </span>
            <span>&middot;</span>
            <span className="inline-flex items-center gap-1">
              <MapPin size={12} aria-hidden="true" />
              {order.serviceLocation === "HOME_SERVICE"
                ? "Home Service"
                : "Studio Kediri"}
            </span>
          </p>
        </div>

        <div className="text-left sm:text-right">
          <span
            className={`inline-flex rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] ${statusBadgeClass}`}
          >
            {statusLabel}
          </span>
          <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-ink">
            {formatIdr(order.payableNowIdr)}
            {order.remainingIdr > 0 ? (
              <span className="ml-1.5 text-[11px] font-normal text-muted">
                ({locale === "id" ? "sisa" : "bal"}{" "}
                {formatIdr(order.remainingIdr)})
              </span>
            ) : null}
          </p>
        </div>
      </div>

      {/* 4-Stage Visual Progress Stepper */}
      <div className="mt-5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
            {locale === "id" ? "Progres Tiket" : "Ticket Progress"}
          </span>
          <span className="font-mono text-xs font-medium tabular-nums text-accent">
            {progress.percent}%
          </span>
        </div>

        {/* Continuous thin progress bar */}
        <div
          aria-hidden="true"
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface"
        >
          <div
            className="h-full rounded-full bg-accent transition-all duration-500"
            style={{ width: `${progress.percent}%` }}
          />
        </div>

        {/* 4 Milestone Nodes */}
        <ol className="mt-4 grid gap-3 sm:grid-cols-4">
          {progress.steps.map((step, index) => (
            <li
              key={step.key}
              className="flex items-start gap-2.5 sm:flex-col sm:gap-2"
            >
              <span
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors ${stepCircleClass(step.state)}`}
              >
                {step.state === "done" ? (
                  <Check size={14} weight="bold" aria-hidden="true" />
                ) : step.state === "warning" ? (
                  <WarningCircle size={14} weight="bold" aria-hidden="true" />
                ) : step.state === "cancelled" ? (
                  <X size={13} weight="bold" aria-hidden="true" />
                ) : (
                  <span className="font-mono text-[11px]">{index + 1}</span>
                )}
              </span>
              <div className="min-w-0">
                <p
                  className={`text-xs font-medium leading-snug ${
                    step.state === "upcoming" || step.state === "cancelled"
                      ? "text-muted"
                      : "text-ink"
                  }`}
                >
                  {locale === "id" ? step.labelId : step.labelEn}
                </p>
                {step.state === "current" ? (
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-accent">
                    {locale === "id" ? "Tahap Aktif" : "In Progress"}
                  </p>
                ) : step.state === "warning" ? (
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-accent">
                    {locale === "id" ? "Perlu Tindakan" : "Action Needed"}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Contextual Action Note + Hold Deadline / Admin Rejection */}
      <div className="mt-5 rounded-xl border border-hairline bg-surface/65 p-3.5 text-xs text-ink">
        <p className="leading-relaxed">
          {locale === "id" ? progress.nextActionId : progress.nextActionEn}
        </p>

        {order.status === "PENDING_PAYMENT" ? (
          <p className="mt-2 flex items-center gap-1.5 font-mono text-[11px] text-accent">
            <Clock size={13} aria-hidden="true" />
            <span>
              {locale === "id" ? "Batas hold slot:" : "Hold expires:"}{" "}
              {formatDateTimeShort(order.expiresAt, locale)} WIB
            </span>
          </p>
        ) : null}

        {order.status === "PAYMENT_REJECTED" && latestProof?.adminNote ? (
          <p className="mt-2 flex items-start gap-1.5 text-accent">
            <WarningCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              <strong>
                {locale === "id" ? "Catatan Admin:" : "Admin Note:"}
              </strong>{" "}
              {latestProof.adminNote}
            </span>
          </p>
        ) : null}
      </div>

      {/* Package Summary + Recent Status History + CTA */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-hairline pt-4">
        <div className="space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            {locale === "id" ? "Paket Dipesan" : "Booked Packages"}
          </p>
          <p className="text-xs font-medium text-ink">
            {order.items
              .map(
                (item) =>
                  `${item.quantity}x ${locale === "id" ? item.nameId : item.nameEn}`,
              )
              .join(" · ")}
          </p>
          {order.history.length > 0 ? (
            <p className="font-mono text-[11px] text-muted">
              {locale === "id" ? "Pembaruan terakhir:" : "Last update:"}{" "}
              {formatDateTimeShort(
                order.history[order.history.length - 1].createdAt,
                locale,
              )}{" "}
              WIB
            </p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => onOpenBookings(progress.needsUpload)}
          className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium transition-colors ${
            progress.needsUpload
              ? "bg-accent text-on-accent hover:bg-accent-hover"
              : "border border-hairline bg-ground text-ink hover:border-accent hover:text-accent"
          }`}
        >
          <span>
            {progress.needsUpload
              ? order.status === "PAYMENT_REJECTED"
                ? locale === "id"
                  ? "Upload Ulang Bukti"
                  : "Re-upload Proof"
                : locale === "id"
                  ? "Bayar & Upload Bukti"
                  : "Pay & Upload Proof"
              : locale === "id"
                ? "Lihat di Booking Saya"
                : "View in My Bookings"}
          </span>
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
