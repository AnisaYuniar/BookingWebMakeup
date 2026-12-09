"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  SignOut,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { formatIdr } from "@/lib/format";
import { useLocale } from "@/lib/i18n/context";
import type { UserProfile } from "@/lib/auth/session";
import type { PaymentScheme } from "@/lib/booking/payment-scheme";
import { QrisPaymentCard } from "@/components/booking/QrisPaymentCard";
import { submitPaymentProofAction } from "@/app/actions/user";

export type UserOrderView = {
  id: string;
  trackingCode: string;
  status: string;
  serviceLocation: "STUDIO" | "HOME_SERVICE";
  serviceAddress: string | null;
  slotStart: string;
  slotEnd: string;
  totalAmountIdr: number;
  paymentScheme: PaymentScheme;
  payableNowIdr: number;
  remainingIdr: number;
  skinNotes: string | null;
  expiresAt: string;
  createdAt: string;
  items: {
    id: string;
    packageId: string;
    nameId: string;
    nameEn: string;
    quantity: number;
    unitPriceIdr: number;
    unitDurationMinutes: number;
  }[];
  proofs: {
    id: string;
    bankSenderName: string;
    referenceNumber: string | null;
    reviewStatus: string;
    adminNote: string | null;
    uploadedAt: string;
    reviewedAt: string | null;
    signedUrl: string | null;
  }[];
  history: {
    id: string;
    toStatus: string;
    note: string | null;
    createdAt: string;
  }[];
};

export type PaymentMethodInfo = {
  id: string;
  code: string;
  nameId: string;
  nameEn: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  instructionsId: string;
  instructionsEn: string;
};

type FilterTab = "ALL" | "ACTION" | "ACTIVE" | "DONE";

const STATUS_BADGE: Record<string, { id: string; en: string; cls: string }> = {
  PENDING_PAYMENT: {
    id: "Menunggu Pembayaran",
    en: "Pending Payment",
    cls: "border-ink/25 bg-surface text-ink",
  },
  WAITING_VERIFICATION: {
    id: "Menunggu Verifikasi",
    en: "Waiting Verification",
    cls: "border-accent/40 bg-blush text-ink",
  },
  PAYMENT_REJECTED: {
    id: "Bukti Ditolak",
    en: "Payment Rejected",
    cls: "border-accent bg-accent/15 text-accent",
  },
  VERIFIED_PAID: {
    id: "Terkonfirmasi / Lunas",
    en: "Verified & Paid",
    cls: "border-ink/30 bg-elevated text-ink",
  },
  COMPLETED: {
    id: "Selesai",
    en: "Completed",
    cls: "border-hairline bg-surface/60 text-muted",
  },
  CANCELLED: {
    id: "Dibatalkan",
    en: "Cancelled",
    cls: "border-hairline bg-surface/60 text-muted",
  },
  EXPIRED: {
    id: "Kedaluwarsa",
    en: "Expired",
    cls: "border-hairline bg-surface/60 text-muted",
  },
};

function formatDateTimeWib(iso: string, locale: "id" | "en") {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

function ProofUploadForm({
  order,
  locale,
  defaultSender,
  onSuccess,
}: {
  order: UserOrderView;
  locale: "id" | "en";
  defaultSender: string;
  onSuccess: (msg: string) => void;
}) {
  const [senderName, setSenderName] = useState(defaultSender);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("orderId", order.id);

    startTransition(async () => {
      const res = await submitPaymentProofAction(formData);
      if (!res.ok) {
        setError(res.message ?? "Gagal mengirim bukti transfer.");
        return;
      }
      onSuccess(res.message ?? "Bukti transfer berhasil dikirim.");
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3 border-t border-hairline pt-4">
      <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent">
        {order.status === "PAYMENT_REJECTED"
          ? locale === "id"
            ? "Upload Ulang Bukti Pembayaran"
            : "Re-upload Payment Proof"
          : locale === "id"
            ? "Upload Bukti Pembayaran"
            : "Upload Payment Proof"}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`sender-${order.id}`}
            className="block font-mono text-[11px] uppercase tracking-[0.08em] text-muted"
          >
            {locale === "id" ? "Nama Pengirim Rekening" : "Account Sender Name"}
          </label>
          <input
            id={`sender-${order.id}`}
            name="bankSenderName"
            type="text"
            required
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-ink/25 bg-ground px-3 text-sm text-ink"
          />
        </div>

        <div>
          <label
            htmlFor={`ref-${order.id}`}
            className="block font-mono text-[11px] uppercase tracking-[0.08em] text-muted"
          >
            {locale === "id" ? "No. Referensi (Opsional)" : "Reference No. (Optional)"}
          </label>
          <input
            id={`ref-${order.id}`}
            name="referenceNumber"
            type="text"
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
            placeholder="TRF-..."
            className="mt-1 h-10 w-full rounded-xl border border-ink/25 bg-ground px-3 text-sm text-ink"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor={`file-${order.id}`}
          className="block font-mono text-[11px] uppercase tracking-[0.08em] text-muted"
        >
          {locale === "id"
            ? "Foto Bukti Transfer (JPG/PNG/WEBP, maks 5 MB)"
            : "Transfer Receipt Image (JPG/PNG/WEBP, max 5 MB)"}
        </label>
        <input
          id={`file-${order.id}`}
          name="proofFile"
          type="file"
          required
          accept="image/jpeg,image/png,image/webp"
          className="mt-1 block w-full text-xs text-muted file:mr-3 file:rounded-full file:border file:border-ink/25 file:bg-surface file:px-4 file:py-2 file:text-xs file:font-medium file:text-ink"
        />
      </div>

      {error ? (
        <p role="alert" className="border border-accent bg-accent/10 px-3 py-2 text-xs text-ink">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-60"
      >
        <UploadSimple size={15} aria-hidden="true" />
        <span>
          {isPending
            ? locale === "id"
              ? "Mengunggah..."
              : "Uploading..."
            : locale === "id"
              ? "Kirim Bukti Transfer"
              : "Submit Payment Proof"}
        </span>
      </button>
    </form>
  );
}

export function UserDashboardClient({
  profile,
  orders,
  paymentMethods,
}: {
  profile: UserProfile;
  orders: UserOrderView[];
  paymentMethods: PaymentMethodInfo[];
}) {
  const router = useRouter();
  const { locale } = useLocale();
  const [tab, setTab] = useState<FilterTab>("ALL");
  const [banner, setBanner] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (tab === "ACTION") {
      return orders.filter(
        (o) => o.status === "PENDING_PAYMENT" || o.status === "PAYMENT_REJECTED",
      );
    }
    if (tab === "ACTIVE") {
      return orders.filter(
        (o) => o.status === "WAITING_VERIFICATION" || o.status === "VERIFIED_PAID",
      );
    }
    if (tab === "DONE") {
      return orders.filter(
        (o) => o.status === "COMPLETED" || o.status === "CANCELLED" || o.status === "EXPIRED",
      );
    }
    return orders;
  }, [orders, tab]);

  const handleSignOut = async () => {
    const { createClient } = await import("@/utils/supabase/client");
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <section className="shell-app py-12 md:py-16">
      <div className="flex flex-wrap items-start justify-between gap-6 border-b border-hairline pb-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
            {locale === "id" ? "Panel User" : "Client Dashboard"}
          </p>
          <h1 className="mt-2 text-[clamp(1.75rem,1.25rem+2vw,2.75rem)] font-medium leading-tight tracking-[-0.02em] text-ink">
            {profile.name}
          </h1>
          <p className="mt-1 font-mono text-xs text-muted">
            {profile.email} &middot; {profile.role}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {profile.role === "ADMIN" ? (
            <Link
              href="/admin"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-accent px-4 text-xs font-medium text-accent transition-colors hover:bg-accent hover:text-on-accent"
            >
              <span>{locale === "id" ? "Buka Panel Admin" : "Admin Panel"}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ) : null}
          <Link
            href="/book"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover"
          >
            <span>{locale === "id" ? "Reservasi Jadwal" : "Book Session"}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-hairline px-4 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
          >
            <SignOut size={15} aria-hidden="true" />
            <span>{locale === "id" ? "Keluar" : "Sign Out"}</span>
          </button>
        </div>
      </div>

      {banner ? (
        <div
          role="status"
          className="mt-6 border border-ink/25 bg-blush/60 px-4 py-3 text-sm text-ink"
        >
          {banner}
        </div>
      ) : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ["ALL", locale === "id" ? "Semua" : "All", orders.length],
                [
                  "ACTION",
                  locale === "id" ? "Perlu Upload" : "Action Needed",
                  orders.filter(
                    (o) => o.status === "PENDING_PAYMENT" || o.status === "PAYMENT_REJECTED",
                  ).length,
                ],
                [
                  "ACTIVE",
                  locale === "id" ? "Diproses / Lunas" : "Active",
                  orders.filter(
                    (o) => o.status === "WAITING_VERIFICATION" || o.status === "VERIFIED_PAID",
                  ).length,
                ],
                [
                  "DONE",
                  locale === "id" ? "Riwayat" : "History",
                  orders.filter(
                    (o) =>
                      o.status === "COMPLETED" ||
                      o.status === "CANCELLED" ||
                      o.status === "EXPIRED",
                  ).length,
                ],
              ] as const
            ).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`h-9 rounded-full border px-4 font-mono text-xs uppercase tracking-[0.06em] transition-colors ${tab === key
                    ? "border-accent bg-accent text-on-accent"
                    : "border-hairline bg-surface/60 text-ink hover:border-ink/40"
                  }`}
              >
                {label} ({count})
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="border border-dashed border-hairline bg-surface/40 p-8 text-center">
              <p className="text-sm text-muted">
                {locale === "id"
                  ? "Belum ada pesanan pada kategori ini."
                  : "No bookings found in this filter."}
              </p>
              <Link
                href="/book"
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-on-accent"
              >
                <span>{locale === "id" ? "Buat Reservasi Pertama" : "Create Booking"}</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {filtered.map((order) => {
                const badge = STATUS_BADGE[order.status] ?? {
                  id: order.status,
                  en: order.status,
                  cls: "border-hairline bg-surface text-ink",
                };
                const latestProof = order.proofs[0];
                const canUpload =
                  order.status === "PENDING_PAYMENT" ||
                  order.status === "PAYMENT_REJECTED";

                return (
                  <article
                    key={order.id}
                    className="border border-hairline bg-elevated p-5 md:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
                      <div>
                        <p className="font-mono text-base font-semibold tracking-[0.06em] text-ink">
                          {order.trackingCode}
                        </p>
                        <p className="mt-1 font-mono text-xs tabular-nums text-muted">
                          {formatDateTimeWib(order.slotStart, locale)} WIB &middot;{" "}
                          {order.serviceLocation === "HOME_SERVICE"
                            ? "Home Service"
                            : "Studio"}
                        </p>
                      </div>

                      <div className="text-right">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <span className="inline-flex rounded-full border border-hairline bg-surface px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.05em] text-ink">
                            {order.paymentScheme === "DP_50" ? "DP 50%" : "FULL 100%"}
                          </span>
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] ${badge.cls}`}
                          >
                            {badge[locale]}
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-ink">
                          {formatIdr(order.payableNowIdr)}
                        </p>
                        {order.remainingIdr > 0 ? (
                          <p className="font-mono text-[11px] tabular-nums text-muted">
                            {locale === "id" ? "Sisa:" : "Bal:"} {formatIdr(order.remainingIdr)}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <ul className="mt-3 space-y-1 text-sm text-ink">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-4">
                          <span>
                            {item.quantity}x {locale === "id" ? item.nameId : item.nameEn}
                          </span>
                          <span className="font-mono text-xs tabular-nums text-muted">
                            {formatIdr(item.unitPriceIdr * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.serviceAddress ? (
                      <p className="mt-3 text-xs text-muted">
                        {locale === "id" ? "Alamat:" : "Address:"} {order.serviceAddress}
                      </p>
                    ) : null}

                    {order.status === "PENDING_PAYMENT" ? (
                      <p className="mt-3 flex items-center gap-2 font-mono text-xs text-muted">
                        <Clock size={14} aria-hidden="true" />
                        <span>
                          {locale === "id" ? "Batas hold slot:" : "Hold expires:"}{" "}
                          {formatDateTimeWib(order.expiresAt, locale)} WIB
                        </span>
                      </p>
                    ) : null}

                    {order.status === "PAYMENT_REJECTED" && latestProof?.adminNote ? (
                      <div className="mt-3 flex items-start gap-2 border border-accent bg-accent/10 p-3 text-xs text-ink">
                        <WarningCircle size={16} className="mt-0.5 shrink-0 text-accent" />
                        <div>
                          <p className="font-semibold">
                            {locale === "id" ? "Alasan Penolakan Admin:" : "Admin Rejection Note:"}
                          </p>
                          <p className="mt-0.5">{latestProof.adminNote}</p>
                        </div>
                      </div>
                    ) : null}

                    {latestProof?.signedUrl ? (
                      <div className="mt-3 flex items-center gap-3 border border-hairline bg-surface/40 p-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={latestProof.signedUrl}
                          alt={`Bukti ${order.trackingCode}`}
                          className="h-14 w-14 shrink-0 border border-hairline object-cover"
                        />
                        <div className="min-w-0 text-xs">
                          <p className="font-medium text-ink">
                            {latestProof.bankSenderName}
                          </p>
                          <p className="font-mono text-[11px] text-muted">
                            {latestProof.reviewStatus} &middot;{" "}
                            {formatDateTimeWib(latestProof.uploadedAt, locale)}
                          </p>
                        </div>
                      </div>
                    ) : null}

                    {canUpload ? (
                      <>
                        <QrisPaymentCard
                          totalAmountIdr={order.totalAmountIdr}
                          paymentScheme={order.paymentScheme}
                          payableNowIdr={order.payableNowIdr}
                          locale={locale}
                        />
                        <ProofUploadForm
                          order={order}
                          locale={locale}
                          defaultSender={profile.name}
                          onSuccess={(msg) => {
                            setBanner(msg);
                            router.refresh();
                          }}
                        />
                      </>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <div className="border border-hairline bg-surface/60 p-5">
            <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
              {locale === "id" ? "Rekening Pembayaran Resmi" : "Official Payment Accounts"}
            </h2>
            <div className="mt-4 space-y-4">
              {paymentMethods.map((pm) => (
                <div key={pm.id} className="border-b border-hairline pb-3 last:border-b-0 last:pb-0">
                  <p className="text-sm font-medium text-ink">
                    {locale === "id" ? pm.nameId : pm.nameEn}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-ink">
                    {pm.accountNumber}
                  </p>
                  <p className="text-xs text-muted">a.n. {pm.accountHolder}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {locale === "id" ? pm.instructionsId : pm.instructionsEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
