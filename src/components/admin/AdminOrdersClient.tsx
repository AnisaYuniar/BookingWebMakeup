"use client";

import React, { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  MagnifyingGlass,
  WhatsappLogo,
  XCircle,
} from "@phosphor-icons/react";
import { formatIdr } from "@/lib/format";
import { normalizeWhatsAppPhone } from "@/lib/auth/roles";
import type { PaymentScheme } from "@/lib/booking/payment-scheme";
import {
  updateOrderStatusAction,
  verifyPaymentAction,
} from "@/app/actions/admin";

export type AdminOrderRow = {
  id: string;
  trackingCode: string;
  status: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  serviceLocation: "STUDIO" | "HOME_SERVICE";
  serviceAddress: string | null;
  slotStart: string;
  slotEnd: string;
  totalAmountIdr: number;
  paymentScheme: PaymentScheme;
  paymentMethodName: string;
  payableNowIdr: number;
  remainingIdr: number;
  skinNotes: string | null;
  createdAt: string;
  items: {
    id: string;
    name: string;
    quantity: number;
    unitPriceIdr: number;
  }[];
  proofs: {
    id: string;
    paymentMethodName: string;
    paymentScheme: PaymentScheme;
    amountIdr: number;
    bankSenderName: string;
    referenceNumber: string | null;
    reviewStatus: string;
    adminNote: string | null;
    uploadedAt: string;
    signedUrl: string | null;
  }[];
  references: {
    id: string;
    signedUrl: string | null;
  }[];
};

const STATUS_FILTERS = [
  "ALL",
  "WAITING_VERIFICATION",
  "PENDING_PAYMENT",
  "PAYMENT_REJECTED",
  "VERIFIED_PAID",
  "COMPLETED",
  "CANCELLED",
  "EXPIRED",
] as const;

export function AdminOrdersClient({
  orders,
  initialQuery = "",
}: {
  orders: AdminOrderRow[];
  initialQuery?: string;
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [query, setQuery] = useState(initialQuery);
  const [rejectNotes, setRejectNotes] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "ALL" && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.trackingCode.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerEmail.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, query]);

  const handleVerify = (
    order: AdminOrderRow,
    decision: "APPROVE" | "REJECT",
  ) => {
    setFeedback(null);
    const latestProof = order.proofs[0];
    const adminNote = rejectNotes[order.id]?.trim();

    startTransition(async () => {
      const res = await verifyPaymentAction({
        orderId: order.id,
        proofId: latestProof?.id,
        decision,
        adminNote,
      });
      setFeedback({
        ok: res.ok,
        text: res.message ?? (res.ok ? "Diperbarui." : "Gagal memperbarui."),
      });
      if (res.ok) router.refresh();
    });
  };

  const handleLifecycle = (
    orderId: string,
    nextStatus: "COMPLETED" | "CANCELLED",
  ) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateOrderStatusAction({ orderId, nextStatus });
      setFeedback({
        ok: res.ok,
        text: res.message ?? (res.ok ? "Status diperbarui." : "Gagal."),
      });
      if (res.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
            Payment Verification
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-[-0.02em] text-ink">
            Verifikasi Order & Bukti Bayar
          </h1>
        </div>

        <div className="relative w-full sm:w-72">
          <MagnifyingGlass
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari NCHA-..., nama, email"
            className="h-10 w-full rounded-full border border-ink/25 bg-elevated pl-9 pr-4 text-xs text-ink placeholder:text-muted/70"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {STATUS_FILTERS.map((status) => {
          const count =
            status === "ALL"
              ? orders.length
              : orders.filter((o) => o.status === status).length;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`h-8 rounded-full border px-3 font-mono text-[11px] uppercase tracking-[0.05em] transition-colors ${
                statusFilter === status
                  ? "border-accent bg-accent text-on-accent"
                  : "border-hairline bg-surface/60 text-ink hover:border-ink/40"
              }`}
            >
              {status} ({count})
            </button>
          );
        })}
      </div>

      {feedback ? (
        <p
          role="status"
          className={`border px-4 py-3 text-xs ${
            feedback.ok
              ? "border-ink/25 bg-blush/60 text-ink"
              : "border-accent bg-accent/10 text-ink"
          }`}
        >
          {feedback.text}
        </p>
      ) : null}

      {filtered.length === 0 ? (
        <div className="border border-dashed border-hairline bg-surface/40 p-8 text-center text-sm text-muted">
          Tidak ada order yang cocok dengan filter ini.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const latestProof = order.proofs[0];
            const waPhone = normalizeWhatsAppPhone(order.customerPhone);
            const waText = encodeURIComponent(
              `Halo ${order.customerName}, terkait reservasi Make Up by Nicha (${order.trackingCode}), status saat ini: ${order.status}.`,
            );
            const canVerify = order.status === "WAITING_VERIFICATION" && latestProof?.reviewStatus === "PENDING";

            return (
              <article
                key={order.id}
                className="border border-hairline bg-elevated p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-base font-semibold text-ink">
                        {order.trackingCode}
                      </span>
                      <span className="rounded-full border border-hairline bg-surface px-3 py-0.5 font-mono text-[11px]">
                        {order.status}
                      </span>
                      <span className="rounded-full border border-accent/40 bg-blush px-2.5 py-0.5 font-mono text-[10px] font-medium text-ink">
                        {order.status === "PENDING_PAYMENT" && order.proofs.length === 0 ? "Belum dipilih" : order.paymentScheme === "DP_50" ? "DP 50%" : "FULL 100%"}
                      </span>
                      {order.proofs.length > 0 && <span className="rounded-full border border-hairline px-2.5 py-0.5 font-mono text-[10px] text-ink">{order.paymentMethodName}</span>}
                    </div>
                    <p className="mt-1 text-sm font-medium text-ink">
                      {order.customerName} &middot;{" "}
                      <span className="font-mono text-xs text-muted">
                        {order.customerEmail} &middot; {order.customerPhone}
                      </span>
                    </p>
                    <p className="mt-1 font-mono text-xs tabular-nums text-muted">
                      {new Intl.DateTimeFormat("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Jakarta",
                      }).format(new Date(order.slotStart))}{" "}
                      WIB &middot; {order.serviceLocation}
                      {order.serviceAddress ? ` (${order.serviceAddress})` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right">
                      <span className="block font-mono text-base font-semibold tabular-nums text-ink">
                        {formatIdr(order.payableNowIdr)}
                      </span>
                      {order.remainingIdr > 0 ? (
                        <span className="block font-mono text-[11px] tabular-nums text-muted">
                          Total {formatIdr(order.totalAmountIdr)} &middot; Sisa {formatIdr(order.remainingIdr)}
                        </span>
                      ) : null}
                    </div>
                    {waPhone ? (
                      <a
                        href={`https://wa.me/${waPhone}?text=${waText}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink/25 px-3.5 text-xs font-medium text-ink hover:border-accent hover:text-accent"
                      >
                        <WhatsappLogo size={15} aria-hidden="true" />
                        <span>WhatsApp</span>
                      </a>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 grid gap-5 xl:grid-cols-12">
                  <div className="space-y-3 xl:col-span-5">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                        Paket
                      </p>
                      <ul className="mt-1 space-y-1 text-xs text-ink">
                        {order.items.map((item) => (
                          <li key={item.id}>
                            {item.quantity}x {item.name} (
                            {formatIdr(item.unitPriceIdr * item.quantity)})
                          </li>
                        ))}
                      </ul>
                    </div>

                    {order.skinNotes ? (
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                          Catatan Kulit
                        </p>
                        <p className="mt-1 text-xs text-ink">{order.skinNotes}</p>
                      </div>
                    ) : null}

                    {order.references.length > 0 ? (
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                          Foto Referensi ({order.references.length})
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          {order.references.map((ref) =>
                            ref.signedUrl ? (
                              <a
                                key={ref.id}
                                href={ref.signedUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="block border border-hairline"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={ref.signedUrl}
                                  alt="Referensi klien"
                                  className="h-16 w-16 object-cover"
                                />
                              </a>
                            ) : null,
                          )}
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <div className="space-y-3 xl:col-span-7">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      Bukti Pembayaran Terbaru
                    </p>

                    {latestProof ? (
                      <div className="flex flex-wrap items-start gap-3 border border-hairline bg-surface/40 p-3">
                        {latestProof.signedUrl ? (
                          <a
                            href={latestProof.signedUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="shrink-0 border border-hairline"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={latestProof.signedUrl}
                              alt={`Bukti ${order.trackingCode}`}
                              className="h-24 w-24 object-cover"
                            />
                          </a>
                        ) : null}
                        <div className="min-w-0 flex-1 text-xs">
                          <p className="font-medium text-ink">
                            Pengirim: {latestProof.bankSenderName}
                          </p>
                          <p className="mt-1 font-mono text-[11px] text-ink">
                            {latestProof.paymentMethodName} · {latestProof.paymentScheme === "DP_50" ? "DP 50%" : "FULL 100%"} · {formatIdr(latestProof.amountIdr)}
                          </p>
                          {latestProof.referenceNumber ? (
                            <p className="font-mono text-[11px] text-muted">
                              Ref: {latestProof.referenceNumber}
                            </p>
                          ) : null}
                          <p className="mt-1 font-mono text-[11px] text-muted">
                            Status: {latestProof.reviewStatus}
                          </p>
                          {latestProof.adminNote ? (
                            <p className="mt-1 text-xs text-muted">
                              Catatan: {latestProof.adminNote}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    ) : (
                      <p className="border border-dashed border-hairline p-3 text-xs text-muted">
                        Klien belum mengunggah bukti pembayaran.
                      </p>
                    )}

                    {canVerify ? (
                      <div className="space-y-2 border-t border-hairline pt-3">
                        <input
                          type="text"
                          value={rejectNotes[order.id] ?? ""}
                          onChange={(e) =>
                            setRejectNotes((prev) => ({
                              ...prev,
                              [order.id]: e.target.value,
                            }))
                          }
                          placeholder="Catatan / alasan penolakan (wajib jika Reject)"
                          className="h-9 w-full rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleVerify(order, "APPROVE")}
                            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-xs font-medium text-on-accent hover:bg-accent-hover disabled:opacity-60"
                          >
                            <CheckCircle size={15} aria-hidden="true" />
                            <span>Approve & Kunci Slot</span>
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleVerify(order, "REJECT")}
                            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-accent px-4 text-xs font-medium text-accent hover:bg-accent/10 disabled:opacity-60"
                          >
                            <XCircle size={15} aria-hidden="true" />
                            <span>Reject Bukti</span>
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleLifecycle(order.id, "CANCELLED")}
                            className="inline-flex h-9 items-center rounded-full border border-hairline px-4 text-xs text-muted hover:border-ink/40 hover:text-ink disabled:opacity-60"
                          >
                            Batalkan Order
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {order.status === "VERIFIED_PAID" ? (
                      <div className="flex flex-wrap gap-2 border-t border-hairline pt-3">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleLifecycle(order.id, "COMPLETED")}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-xs font-medium text-on-accent hover:bg-accent-hover disabled:opacity-60"
                        >
                          <CheckCircle size={15} aria-hidden="true" />
                          <span>Tandai Selesai</span>
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleLifecycle(order.id, "CANCELLED")}
                          className="inline-flex h-9 items-center rounded-full border border-hairline px-4 text-xs text-muted hover:border-accent hover:text-accent disabled:opacity-60"
                        >
                          Batalkan & Lepas Slot
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
