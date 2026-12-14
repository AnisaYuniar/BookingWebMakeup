"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, ArrowClockwise, Check, Copy, LockKey, Ticket } from "@phosphor-icons/react";
import Link from "@/components/transitions/TransitionLink";
import { guestTicketHref, useGuestTicket } from "@/lib/booking/use-guest-ticket";
import { useLocale } from "@/lib/i18n/context";
import { formatIdr } from "@/lib/format";
import { site } from "@/data/site";
import { canContinuePayment, ticketStatus, ticketTime } from "./ticket-presentation";

export function TrackDetail({ code }: { code: string }) {
  const { dict, locale } = useLocale();
  const copy = dict.tracking;
  const { ticket, summary, token, loading, error, checkedAt, refresh } = useGuestTicket(code);
  const [clipboard, setClipboard] = useState<{ code: string; result: "copied" | "failed" } | null>(null);
  const [clock, setClock] = useState(0);
  useEffect(() => {
    if (!ticket?.expiresAt) return;
    const timer = window.setTimeout(() => setClock(Date.now()), Math.max(0, Math.min(Date.parse(ticket.expiresAt) - Date.now(), 2_147_483_647)));
    return () => window.clearTimeout(timer);
  }, [ticket?.expiresAt]);
  const status = ticketStatus(ticket?.status ?? summary?.status ?? "", copy);
  async function copyLink() {
    if (!token) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/track/${encodeURIComponent(code)}?token=${encodeURIComponent(token)}`);
      setClipboard({ code, result: "copied" });
    } catch { setClipboard({ code, result: "failed" }); }
  }

  return <section className="tracking-detail">
    <div className="tracking-detail-heading" data-track-enter><Link href="/track" className="tracking-back"><ArrowLeft size={16} aria-hidden="true" />{copy.another}</Link><p className="tracking-eyebrow">{copy.statusEyebrow}</p><h1>{code}</h1></div>
    {loading && !ticket && !summary ? <div key="loading" className="tracking-paper tracking-loading" role="status" data-track-enter><Ticket size={32} weight="light" aria-hidden="true" /><p>{copy.loading}</p><span className="tracking-skeleton" aria-hidden="true" /><span className="tracking-skeleton tracking-skeleton-short" aria-hidden="true" /></div>
      : error ? <div key="error" className="tracking-paper tracking-error" data-track-enter><span className="tracking-micro">{copy.edition}</span><h2>{error === "not-found" ? copy.notFoundTitle : copy.unavailableTitle}</h2><p role="alert" className="tracking-muted">{error === "not-found" ? copy.notFound : copy.unavailable}</p><div className="tracking-action-row"><button className="tracking-primary" onClick={refresh}>{copy.retry}<ArrowClockwise size={17} aria-hidden="true" /></button><Link href="/track" className="tracking-text-link">{copy.another}</Link></div></div>
      : <div key="ticket" className="tracking-detail-grid" data-track-enter>
        <div className="tracking-detail-primary">
          <section className="tracking-paper tracking-status-card" aria-label={copy.ticketLabel}>
            <div className="tracking-card-top"><Ticket size={24} weight="light" aria-hidden="true" /><span className="tracking-micro">{copy.ticketLabel}</span></div>
            <span className="tracking-status" data-tone={status.tone}><span aria-hidden="true" />{status.label}</span>
            <h2>{status.label}</h2><p className="tracking-muted tracking-status-description">{status.description}</p>
            <div className="tracking-perforation" aria-hidden="true" />
            <div className="tracking-refresh-row"><div><p className="tracking-field-label">{copy.checked}</p><p className="tracking-muted tracking-checked">{checkedAt ? ticketTime(new Date(checkedAt).toISOString(), locale) : "—"}</p></div><button type="button" className="tracking-secondary" disabled={loading} onClick={refresh}><ArrowClockwise size={16} aria-hidden="true" />{loading ? copy.checking : copy.refresh}</button></div>
          </section>
          {ticket ? <>
            <section className="tracking-paper tracking-facts" aria-label={locale === "id" ? "Ringkasan tiket" : "Ticket summary"}>
              <p className="tracking-micro">NICHA / {copy.detailsEyebrow}</p><h2>{copy.summaryTitle}</h2>
              <dl className="tracking-facts-grid"><div><dt>{copy.customer}</dt><dd>{ticket.customerName}</dd></div><div><dt>{copy.schedule}</dt><dd>{ticketTime(`${ticket.eventDate}T${ticket.startTime}:00+07:00`, locale)}</dd></div><div><dt>{copy.location}</dt><dd>{ticket.serviceLocation === "STUDIO" ? copy.studio : ticket.serviceAddress || copy.homeService}</dd></div>{ticket.expiresAt && <div><dt>{copy.deadline}</dt><dd>{ticketTime(ticket.expiresAt, locale)}</dd></div>}</dl>
              <h3 className="tracking-field-label">{copy.packages}</h3><ul className="tracking-items">{ticket.items.map(item => <li key={item.packageId}><span>{item.name} × {item.quantity}</span><span>{formatIdr(item.unitPriceIdr * item.quantity)}</span></li>)}</ul><div className="tracking-total"><span>{copy.total}</span><strong>{formatIdr(ticket.totalAmountIdr)}</strong></div>
            </section>
            <section className="tracking-paper tracking-timeline"><p className="tracking-micro">NICHA / {copy.journeyEyebrow}</p><h2>{copy.timeline}</h2>{ticket.timeline.length ? <ol>{ticket.timeline.map((entry, index) => <li key={`${entry.createdAt}-${index}`}><span className="tracking-timeline-dot" aria-hidden="true">{index === ticket.timeline.length - 1 && <Check size={11} />}</span><p>{ticketStatus(entry.status, copy).label}</p>{entry.note && <p className="tracking-muted">{entry.note}</p>}<time dateTime={entry.createdAt}>{ticketTime(entry.createdAt, locale)}</time></li>)}</ol> : <p className="tracking-muted">{copy.emptyTimeline}</p>}</section>
          </> : <section className="tracking-public-note"><LockKey size={22} weight="light" aria-hidden="true" /><div><h2>{copy.privacyTitle}</h2><p>{copy.publicNotice}</p></div></section>}
        </div>
        <aside className="tracking-paper tracking-next"><p className="tracking-micro">{copy.next}</p><h2>{copy.help}</h2><p className="tracking-muted">{ticket ? copy.footer : copy.privacy}</p><div className="tracking-next-actions">
          {canContinuePayment(ticket, token, Math.max(clock, checkedAt ?? 0)) && <Link href={guestTicketHref(`/guest/payment/${encodeURIComponent(code)}`, code, token)} className="tracking-primary">{copy.continuePayment}<ArrowUpRight size={18} aria-hidden="true" /></Link>}
          {!ticket && <Link href={`/login?next=${encodeURIComponent(`/dashboard/payment/${code}`)}`} className="tracking-secondary">{copy.login}<ArrowUpRight size={16} aria-hidden="true" /></Link>}
          <a href={site.whatsappHref} target="_blank" rel="noopener noreferrer" className="tracking-secondary">WhatsApp<ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>{ticket && token && <div className="tracking-secret"><LockKey size={20} weight="light" aria-hidden="true" /><h3>{copy.secretTitle}</h3><p className="tracking-muted">{copy.secret}</p><button type="button" onClick={copyLink} className="tracking-text-link"><Copy size={15} aria-hidden="true" />{copy.copy}</button><p role="status" className="tracking-copy-status">{clipboard?.code === code ? clipboard.result === "copied" ? copy.copied : copy.copyFailed : ""}</p></div>}</aside>
      </div>}
  </section>;
}
