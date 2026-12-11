"use client";

import type { BookingTicket } from "@/lib/booking/tickets";
import { formatIdr } from "@/lib/format";
import { useLocale } from "@/lib/i18n/context";

export function BookingTicketSummary({ ticket }: { ticket: BookingTicket }) {
  const { locale } = useLocale();
  const id = locale === "id";
  return (
    <section aria-label={id ? "Ringkasan tiket" : "Ticket summary"} className="rounded-2xl border border-hairline bg-elevated p-5 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
        <div><p className="font-mono text-[11px] uppercase tracking-widest text-accent">{id ? "Tiket reservasi" : "Booking ticket"}</p><h1 className="mt-2 font-serif text-3xl text-ink">{ticket.code}</h1><p className="mt-1 text-sm text-muted">{ticket.customerName}</p></div>
        <span className="rounded-full bg-blush px-3 py-1 font-mono text-[11px] text-ink">{ticket.status.replaceAll("_", " ")}</span>
      </div>
      <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-muted">{id ? "Jadwal" : "Schedule"}</dt><dd className="mt-1 font-medium text-ink">{ticket.eventDate} · {ticket.startTime} WIB</dd></div>
        <div><dt className="text-xs text-muted">{id ? "Lokasi" : "Location"}</dt><dd className="mt-1 font-medium text-ink">{ticket.serviceLocation === "STUDIO" ? "Studio Make Up by Nicha" : ticket.serviceAddress || "Home Service"}</dd></div>
        <div><dt className="text-xs text-muted">{id ? "Total paket" : "Package total"}</dt><dd className="mt-1 font-mono font-semibold text-ink">{formatIdr(ticket.totalAmountIdr)}</dd></div>
        {ticket.expiresAt && <div><dt className="text-xs text-muted">{id ? "Batas tahan slot" : "Slot hold deadline"}</dt><dd className="mt-1 text-ink">{new Intl.DateTimeFormat(id ? "id-ID" : "en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(ticket.expiresAt))} WIB</dd></div>}
      </dl>
      <ul className="mt-5 divide-y divide-hairline border-t border-hairline text-sm text-ink">
        {ticket.items.map(item => <li key={item.packageId} className="flex justify-between gap-4 py-2"><span>{item.name} × {item.quantity}</span><span className="font-mono">{formatIdr(item.unitPriceIdr * item.quantity)}</span></li>)}
      </ul>
    </section>
  );
}
