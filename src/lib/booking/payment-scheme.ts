export type PaymentScheme = "DP_50" | "FULL";

const META_PREFIX_RE = /^\[PAYMENT:(DP_50|FULL)\|PAYABLE:(\d+)\]\n?/;

export function calculatePayableNow(
  totalAmountIdr: number,
  scheme: PaymentScheme,
): number {
  if (totalAmountIdr <= 0) return 0;
  return scheme === "DP_50"
    ? Math.ceil(totalAmountIdr * 0.5)
    : totalAmountIdr;
}

export function encodeSkinNotesWithPayment(
  scheme: PaymentScheme,
  totalAmountIdr: number,
  rawSkinNotes?: string | null,
): string {
  const payable = calculatePayableNow(totalAmountIdr, scheme);
  const cleanNote = (rawSkinNotes ?? "").replace(META_PREFIX_RE, "").trim();
  const header = `[PAYMENT:${scheme}|PAYABLE:${payable}]`;
  return cleanNote ? `${header}\n${cleanNote}` : header;
}

export function parsePaymentMeta(
  storedSkinNotes: string | null | undefined,
  totalAmountIdr: number,
): {
  paymentScheme: PaymentScheme;
  payableNowIdr: number;
  remainingIdr: number;
  cleanSkinNotes: string | null;
} {
  const raw = storedSkinNotes ?? "";
  const match = raw.match(META_PREFIX_RE);
  if (match) {
    const scheme = match[1] as PaymentScheme;
    const payable = Number(match[2]);
    const clean = raw.replace(META_PREFIX_RE, "").trim();
    return {
      paymentScheme: scheme,
      payableNowIdr: payable,
      remainingIdr: Math.max(0, totalAmountIdr - payable),
      cleanSkinNotes: clean || null,
    };
  }

  return {
    paymentScheme: "FULL",
    payableNowIdr: totalAmountIdr,
    remainingIdr: 0,
    cleanSkinNotes: raw.trim() || null,
  };
}
