"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/transitions/TransitionLink";
import { usePageTransition } from "@/components/transitions/context";
import { useLocale } from "@/lib/i18n/context";
import { guestTicketHref, useGuestTicket } from "@/lib/booking/use-guest-ticket";
import { PaymentCheckout, type PaymentMethodOption } from "./PaymentCheckout";
import { BookingTicketSummary } from "./BookingTicketSummary";

export function GuestPaymentClient({ code, paymentMethods }: { code: string; paymentMethods: PaymentMethodOption[] }) {
  const { dict } = useLocale();
  const copy = dict.tracking;
  const { ticket, token, loading, error, refresh } = useGuestTicket(code);
  const { navigate } = usePageTransition();
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  if (loading) return <p role="status" className="text-sm text-muted">{copy.loading}</p>;
  if (error) return <section className="rounded-2xl border border-hairline bg-elevated p-6"><h1 className="font-serif text-3xl">{error === "not-found" ? copy.notFoundTitle : copy.unavailableTitle}</h1><p role="alert" className="mt-3 text-sm text-muted">{error === "not-found" ? copy.notFound : copy.unavailable}</p><button className="mt-4 text-accent underline" onClick={refresh}>{copy.retry}</button></section>;
  if (!ticket) return <section className="mx-auto max-w-xl rounded-2xl border border-hairline bg-elevated p-7"><h1 className="font-serif text-3xl">{copy.privacyTitle}</h1><p className="mt-4 text-sm text-muted">{copy.publicNotice}</p><Link href={`/track/${encodeURIComponent(code)}`} className="mt-5 block text-accent underline">{copy.ticketLabel}</Link><Link href={`/login?next=${encodeURIComponent(`/dashboard/payment/${code}`)}`} className="mt-3 block text-accent underline">{copy.login}</Link></section>;
  return <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.78fr)] lg:items-start"><BookingTicketSummary ticket={ticket} /><aside className="space-y-5 rounded-2xl border border-hairline bg-elevated p-5 md:p-7"><PaymentCheckout key={ticket.code} ticket={ticket} methods={paymentMethods} token={token ?? undefined} onSuccess={() => { void navigate(guestTicketHref(`/track/${encodeURIComponent(code)}`, code, token)).then(() => router.refresh()); }} />{token && <div className="border-t border-hairline pt-5"><p className="text-xs text-muted">{copy.secret}</p><button className="mt-3 text-xs text-accent underline" onClick={async () => { try { await navigator.clipboard.writeText(`${location.origin}/track/${encodeURIComponent(code)}?token=${encodeURIComponent(token)}`); setCopied(true); } catch { setCopied(false); } }}>{copied ? copy.copied : copy.copy}</button></div>}</aside></div>;
}
