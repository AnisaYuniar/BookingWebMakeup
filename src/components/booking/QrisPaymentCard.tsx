"use client";

import React from "react";
import { formatIdr } from "@/lib/format";
import type { PaymentScheme } from "@/lib/booking/payment-scheme";

export function QrisPaymentCard({
  totalAmountIdr,
  paymentScheme = "FULL",
  payableNowIdr,
  locale = "id",
}: {
  totalAmountIdr: number;
  paymentScheme?: PaymentScheme;
  payableNowIdr?: number;
  locale?: "id" | "en";
}) {
  const payable =
    payableNowIdr ??
    (paymentScheme === "DP_50"
      ? Math.ceil(totalAmountIdr * 0.5)
      : totalAmountIdr);
  const remaining = Math.max(0, totalAmountIdr - payable);

  return (
    <div className="mt-4 flex flex-wrap items-center gap-4 border border-hairline bg-surface/60 p-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/qris-nicha.svg"
        alt="QRIS Make Up by Nicha"
        className="h-36 w-32 shrink-0 border border-hairline bg-elevated object-contain"
      />
      <div className="min-w-0 flex-1 space-y-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent">
            QRIS Make Up by Nicha
          </span>
          <span className="rounded-full border border-accent/40 bg-blush px-2.5 py-0.5 font-mono text-[10px] font-medium text-ink">
            {paymentScheme === "DP_50"
              ? locale === "id"
                ? "DP Minimal 50%"
                : "50% Deposit"
              : locale === "id"
                ? "Bayar Full 100%"
                : "Full Payment 100%"}
          </span>
        </div>

        <p className="font-mono text-sm font-semibold tabular-nums text-ink">
          {locale === "id" ? "Nominal Bayar Sekarang:" : "Payable Now:"}{" "}
          <span className="text-accent">{formatIdr(payable)}</span>
        </p>

        {remaining > 0 ? (
          <p className="font-mono text-[11px] tabular-nums text-muted">
            {locale === "id" ? "Sisa Pelunasan Hari-H:" : "Remaining Balance:"}{" "}
            {formatIdr(remaining)} (Total {formatIdr(totalAmountIdr)})
          </p>
        ) : null}

        <p className="text-muted">
          {locale === "id"
            ? "Scan QRIS di atas atau transfer ke rekening resmi (BCA / Mandiri), lalu unggah bukti bayar di bawah ini."
            : "Scan the QRIS above or transfer to our official bank account, then upload your payment receipt below."}
        </p>
      </div>
    </div>
  );
}
