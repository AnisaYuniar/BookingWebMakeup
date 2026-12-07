export type Locale = "id" | "en";

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatIdr(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError("Amount must be a non-negative finite number");
  }
  return idrFormatter.format(amount);
}

export function formatDuration(minutes: number, locale: Locale = "id"): string {
  if (!Number.isFinite(minutes) || minutes < 0) {
    throw new RangeError("Duration must be a non-negative finite number");
  }
  return locale === "en" ? `${Math.round(minutes)} min` : `${Math.round(minutes)} mnt`;
}
