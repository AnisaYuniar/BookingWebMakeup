"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useLocale } from "@/lib/i18n/context";
import { calculatePayableNow, type PaymentScheme } from "@/lib/booking/payment-scheme";
import type { BookingTicket } from "@/lib/booking/tickets";
import { formatIdr } from "@/lib/format";
import { QrisPaymentCard } from "@/components/booking/QrisPaymentCard";

export type PaymentMethodOption = {
  code: string;
  nameId: string;
  nameEn: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  instructionsId: string;
  instructionsEn: string;
};

export function PaymentCheckout({ ticket, methods, token, onSuccess }: {
  ticket: BookingTicket;
  methods: PaymentMethodOption[];
  token?: string;
  onSuccess: () => void;
}) {
  const { locale } = useLocale();
  const id = locale === "id";
  const [methodCode, setMethodCode] = useState(ticket.paymentMethodCode || "QRIS_STUDIO");
  const [scheme, setScheme] = useState<PaymentScheme>(ticket.paymentScheme ?? "FULL");
  const [sender, setSender] = useState(ticket.customerName);
  const [reference, setReference] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    refresh();
    const timer = window.setInterval(refresh, 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const selectedMethod = methods.find(method => method.code === methodCode);
  const payable = calculatePayableNow(ticket.totalAmountIdr, scheme);
  const canPay = ticket.status === "PENDING_PAYMENT" || ticket.status === "PAYMENT_REJECTED";
  const expired = Boolean(now !== null && ticket.expiresAt && new Date(ticket.expiresAt).getTime() <= now);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || pending || !canPay || expired || (ticket.expiresAt && new Date(ticket.expiresAt).getTime() <= Date.now())) return;
    setFeedback(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setFeedback(id ? "Bukti harus JPG, PNG, atau WEBP dengan ukuran maksimal 5 MB." : "Proof must be JPG, PNG, or WEBP and at most 5 MB.");
      return;
    }
    const data = new FormData();
    data.set("code", ticket.code);
    data.set("bankSenderName", sender.trim());
    data.set("paymentMethodCode", methodCode);
    data.set("paymentScheme", scheme);
    data.set("proofFile", file);
    if (reference.trim()) data.set("referenceNumber", reference.trim());
    if (token) data.set("token", token);
    setPending(true);
    try {
      const response = await fetch("/api/bookings/proof", { method: "POST", body: data });
      const result = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) {
        setFeedback(result.error ?? (id ? "Bukti belum terkirim. Coba lagi." : "Proof was not submitted. Try again."));
        return;
      }
      onSuccess();
    } catch {
      setFeedback(id ? "Koneksi terputus. Bukti belum terkirim, silakan coba lagi." : "Connection failed. Proof was not submitted; please retry.");
    } finally {
      setPending(false);
    }
  }

  if (!canPay) return <p role="status" className="rounded-xl border border-hairline bg-elevated p-5 text-sm text-ink">{id ? "Tiket ini tidak sedang menunggu pembayaran." : "This ticket is not awaiting payment."}</p>;
  if (expired) return <p role="alert" className="rounded-xl border border-accent/50 bg-blush p-5 text-sm text-ink">{id ? "Masa tahan slot sudah berakhir. Silakan pilih jadwal baru." : "The slot hold has expired. Please choose another schedule."}</p>;

  return (
    <form onSubmit={submit} className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl text-ink">{id ? "Pembayaran Tiket" : "Ticket Payment"}</h2>
        <p className="mt-2 text-sm text-muted">{id ? "Pilih cara bayar dan unggah bukti untuk diperiksa admin." : "Choose a payment option and upload proof for admin review."}</p>
        {ticket.expiresAt && <p className="mt-2 text-xs text-accent">{id ? "Batas pembayaran" : "Payment deadline"}: {new Intl.DateTimeFormat(id ? "id-ID" : "en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(ticket.expiresAt))} WIB</p>}
      </div>
      <div>
        <label htmlFor="payment-method" className="block text-xs font-medium text-ink">{id ? "Metode pembayaran" : "Payment method"}</label>
        <select id="payment-method" value={methodCode} onChange={event => setMethodCode(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-hairline bg-ground px-3 text-sm text-ink">
          <option value="QRIS_STUDIO">QRIS Make Up by Nicha</option>
          {methods.filter(method => method.code !== "QRIS_STUDIO").map(method => <option key={method.code} value={method.code}>{id ? method.nameId : method.nameEn}</option>)}
        </select>
      </div>
      <fieldset>
        <legend className="text-xs font-medium text-ink">{id ? "Jumlah pembayaran" : "Payment amount"}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(["DP_50", "FULL"] as const).map(option => <label key={option} className={`cursor-pointer rounded-full border px-4 py-2 text-xs ${scheme === option ? "border-accent bg-accent text-on-accent" : "border-hairline text-ink"}`}><input type="radio" name="scheme" value={option} checked={scheme === option} onChange={() => setScheme(option)} className="sr-only" />{option === "DP_50" ? "DP 50%" : id ? "Lunas 100%" : "Pay in Full"}</label>)}
        </div>
      </fieldset>
      <p className="rounded-xl bg-blush px-4 py-3 font-mono text-lg font-semibold text-accent">{id ? "Bayar sekarang" : "Pay now"}: {formatIdr(payable)}</p>
      {methodCode === "QRIS_STUDIO" ? <QrisPaymentCard totalAmountIdr={ticket.totalAmountIdr} paymentScheme={scheme} locale={locale} /> : selectedMethod ? <div className="rounded-xl border border-hairline bg-surface p-4 text-sm text-ink"><p className="font-semibold">{selectedMethod.bankName} · {selectedMethod.accountNumber}</p><p>{selectedMethod.accountHolder}</p><p className="mt-2 text-muted">{id ? selectedMethod.instructionsId : selectedMethod.instructionsEn}</p></div> : <p role="alert" className="text-sm text-accent">{id ? "Metode pembayaran tidak tersedia. Pilih metode lain." : "Payment method unavailable. Choose another method."}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-xs text-ink">{id ? "Nama pengirim rekening" : "Sender name"}<input required minLength={2} value={sender} onChange={event => setSender(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-hairline bg-ground px-3 text-sm" /></label>
        <label className="text-xs text-ink">{id ? "Nomor referensi (opsional)" : "Reference number (optional)"}<input value={reference} onChange={event => setReference(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-hairline bg-ground px-3 text-sm" /></label>
      </div>
      <label className="block text-xs text-ink">{id ? "Bukti pembayaran (JPG/PNG/WEBP, maks. 5 MB)" : "Payment proof (JPG/PNG/WEBP, max. 5 MB)"}<input required type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setFile(event.target.files?.[0] ?? null)} className="mt-2 block w-full text-xs file:mr-3 file:rounded-full file:border file:border-hairline file:bg-surface file:px-4 file:py-2" /></label>
      {feedback && <p role="alert" className="rounded-xl border border-accent/50 bg-blush p-3 text-sm text-ink">{feedback}</p>}
      <button type="submit" disabled={pending || !selectedMethod && methodCode !== "QRIS_STUDIO"} className="h-12 rounded-full bg-accent px-7 text-sm font-medium text-on-accent disabled:opacity-50">{pending ? id ? "Mengirim..." : "Submitting..." : id ? "Kirim Bukti Pembayaran" : "Submit Payment Proof"}</button>
    </form>
  );
}
