"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Copy, MagnifyingGlass } from "@phosphor-icons/react";
import { useLocale } from "@/lib/i18n/context";
import type { BookingTicket } from "@/lib/booking/tickets";
import type { PaymentMethodOption } from "@/components/booking/PaymentCheckout";
import { PaymentCheckout } from "@/components/booking/PaymentCheckout";
import { BookingTicketSummary } from "@/components/booking/BookingTicketSummary";

type PublicSummary = { code: string; status: string };

function tokenKey(code: string) { return `nicha-token-${code}`; }

export function GuestTicketClient({ code, mode, paymentMethods = [] }: {
  code: string;
  mode: "track" | "payment";
  paymentMethods?: PaymentMethodOption[];
}) {
  const { locale } = useLocale();
  const id = locale === "id";
  const router = useRouter();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [ticket, setTicket] = useState<BookingTicket | null>(null);
  const [summary, setSummary] = useState<PublicSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    const urlToken = url.searchParams.get("token");
    if (urlToken) {
      window.sessionStorage.setItem(tokenKey(code), urlToken);
      url.searchParams.delete("token");
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
    const saved = urlToken ?? window.sessionStorage.getItem(tokenKey(code));
    void Promise.resolve().then(() => setToken(saved));
  }, [code]);

  useEffect(() => {
    if (token === undefined) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        if (token) {
          const response = await fetch("/api/bookings/track", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code, token }), cache: "no-store",
          });
          const result = await response.json() as { ticket?: BookingTicket; error?: string };
          if (response.ok && result.ticket) {
            if (!cancelled) setTicket(result.ticket);
            return;
          }
          if (response.status === 403 && !cancelled) {
            window.sessionStorage.removeItem(tokenKey(code));
            setToken(null);
            setTicket(null);
          }
          if (mode === "payment" && response.status !== 403) throw new Error(result.error || (id ? "Tautan tiket tidak valid." : "Invalid ticket link."));
        }
        const response = await fetch(`/api/bookings/track?code=${encodeURIComponent(code)}`, { cache: "no-store" });
        const result = await response.json() as { summary?: PublicSummary; error?: string };
        if (!response.ok || !result.summary) throw new Error(result.error || (id ? "Gagal memuat tiket." : "Could not load ticket."));
        if (!cancelled) setSummary(result.summary);
      } catch (failure) {
        if (!cancelled) setError(failure instanceof Error ? failure.message : (id ? "Gagal memuat tiket." : "Could not load ticket."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [code, id, mode, token]);

  async function copySecretLink() {
    if (!token) return;
    const link = `${window.location.origin}/track/${encodeURIComponent(code)}?token=${encodeURIComponent(token)}`;
    try { await navigator.clipboard.writeText(link); setCopied(true); } catch { setCopied(false); }
  }

  if (loading) return <p role="status" className="text-sm text-muted">{id ? "Memuat tiket..." : "Loading ticket..."}</p>;
  if (error && !summary && !ticket) return <div className="rounded-2xl border border-accent/50 bg-blush p-6"><h1 className="font-serif text-2xl text-ink">{id ? "Tiket belum bisa dibuka" : "Ticket unavailable"}</h1><p role="alert" className="mt-3 text-sm text-ink">{error}</p><Link href="/track" className="mt-4 inline-block text-sm text-accent underline">{id ? "Cari tiket lain" : "Find another ticket"}</Link></div>;

  return (
    <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.78fr)] lg:items-start">
      <div className="space-y-6">
        {ticket ? <BookingTicketSummary ticket={ticket} /> : summary ? <section className="rounded-2xl border border-hairline bg-elevated p-6"><p className="font-mono text-[11px] uppercase tracking-widest text-accent">{id ? "Status tiket" : "Ticket status"}</p><h1 className="mt-2 font-serif text-3xl text-ink">{summary.code}</h1><p className="mt-3 rounded-full bg-blush px-3 py-2 font-mono text-xs text-ink">{summary.status.replaceAll("_", " ")}</p><p className="mt-5 text-sm text-muted">{id ? "Gunakan tautan rahasia untuk melihat detail dan membayar. Jika tautan hilang, masuk dengan email pemesan yang terverifikasi." : "Use your secret link for details and payment. If it is lost, sign in with the verified booking email."}</p></section> : null}
        {ticket && mode === "track" && <section className="rounded-2xl border border-hairline bg-elevated p-6"><h2 className="font-serif text-2xl text-ink">{id ? "Perjalanan Tiket" : "Ticket Timeline"}</h2><ol className="mt-4 space-y-3">{ticket.timeline.map((entry, index) => <li key={`${entry.createdAt}-${index}`} className="border-l-2 border-accent pl-4 text-sm"><p className="font-medium text-ink">{entry.status.replaceAll("_", " ")}</p><p className="text-muted">{entry.note}</p></li>)}</ol></section>}
      </div>
      <aside className="space-y-5 rounded-2xl border border-hairline bg-elevated p-5 md:p-7">
        {mode === "payment" && ticket ? <PaymentCheckout key={ticket.code} ticket={ticket} methods={paymentMethods} token={token ?? undefined} onSuccess={() => { router.push(`/track/${encodeURIComponent(code)}`); router.refresh(); }} /> : <>
          <h2 className="font-serif text-2xl text-ink">{id ? "Langkah berikutnya" : "Next step"}</h2>
          {ticket && (ticket.status === "PENDING_PAYMENT" || ticket.status === "PAYMENT_REJECTED") && token ? <Link href={`/guest/payment/${encodeURIComponent(code)}`} className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-medium text-on-accent">{id ? "Lanjutkan Pembayaran" : "Continue to Payment"}<ArrowRight size={16} /></Link> : null}
          <Link href="/track" className="block text-sm text-accent underline">{id ? "Lacak tiket lain" : "Track another ticket"}</Link>
          {!ticket && <Link href={`/login?next=${encodeURIComponent(`/dashboard/payment/${code}`)}`} className="block text-sm text-accent underline">{id ? "Masuk dengan email pemesan" : "Sign in with booking email"}</Link>}
        </>}
        {token && <div className="border-t border-hairline pt-5"><p className="text-xs text-muted">{id ? "Simpan tautan rahasia ini untuk membuka tiket di perangkat lain. Jangan bagikan kepada orang lain." : "Keep this secret link to open your ticket on another device. Do not share it."}</p><button type="button" onClick={copySecretLink} className="mt-3 inline-flex items-center gap-2 rounded-full border border-hairline px-4 py-2 text-xs text-ink"><Copy size={15} />{copied ? id ? "Tautan tersalin" : "Link copied" : id ? "Salin tautan tiket" : "Copy ticket link"}</button></div>}
      </aside>
    </div>
  );
}

export function GuestTrackSearch() {
  const { locale } = useLocale();
  const id = locale === "id";
  const router = useRouter();
  const [code, setCode] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (code.trim()) router.push(`/track/${encodeURIComponent(code.trim().toUpperCase())}`);
  }
  return <section className="mx-auto max-w-2xl rounded-2xl border border-hairline bg-elevated p-6 md:p-10"><p className="font-mono text-[11px] uppercase tracking-widest text-accent">{id ? "Status reservasi" : "Booking status"}</p><h1 className="mt-3 font-serif text-4xl text-ink">{id ? "Lacak Tiket Anda" : "Track Your Ticket"}</h1><p className="mt-3 text-sm text-muted">{id ? "Masukkan kode tiket untuk melihat status ringkas. Tautan rahasia membuka detail lengkap." : "Enter the ticket code for a brief status. Your secret link opens full details."}</p><form onSubmit={submit} className="mt-7 flex flex-col gap-3 sm:flex-row"><label htmlFor="guest-track-code" className="sr-only">{id ? "Kode tiket" : "Ticket code"}</label><input id="guest-track-code" required value={code} onChange={event => setCode(event.target.value)} placeholder="NCHA-123456" className="h-12 flex-1 rounded-xl border border-hairline bg-ground px-4 font-mono text-sm uppercase" /><button type="submit" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-medium text-on-accent"><MagnifyingGlass size={17} />{id ? "Cari Tiket" : "Find Ticket"}</button></form></section>;
}
