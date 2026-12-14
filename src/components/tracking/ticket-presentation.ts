import type { BookingTicket } from "@/lib/booking/tickets";
import type { TrackingDictionary } from "@/lib/i18n/tracking";
import type { Locale } from "@/lib/format";

export function ticketStatus(status: string, copy: TrackingDictionary) {
  return Object.prototype.hasOwnProperty.call(copy.statuses, status) ? copy.statuses[status as keyof typeof copy.statuses] : copy.unknownStatus;
}
export function canContinuePayment(ticket: BookingTicket | null, token: string | null, now: number) {
  return Boolean(ticket && token && ["PENDING_PAYMENT", "PAYMENT_REJECTED"].includes(ticket.status) && (!ticket.expiresAt || Date.parse(ticket.expiresAt) > now));
}
export function ticketTime(value: string, locale: Locale) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return `${new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", { dateStyle: "medium", timeStyle: "short", hour12: false, timeZone: "Asia/Jakarta" }).format(date)} WIB`;
}
