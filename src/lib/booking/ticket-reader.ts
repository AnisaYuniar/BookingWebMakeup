import type { SupabaseClient } from "@supabase/supabase-js";
import { servicePackages } from "@/data/packages";
import { parsePaymentMeta } from "@/lib/booking/payment-scheme";
import type { BookingStatus, BookingTicket } from "@/lib/booking/tickets";

export type TicketOrderRecord = {
  id: string;
  trackingCode: string;
  userId: string | null;
  paymentMethodId: string | null;
  accessTokenHash: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  serviceLocation: "STUDIO" | "HOME_SERVICE";
  serviceAddress: string | null;
  slotStart: string;
  slotEnd: string;
  totalAmountIdr: number;
  skinNotes: string | null;
  status: string;
  createdAt: string;
  expiresAt: string;
};

export function formatWibDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

export function formatWibTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
}

export async function findTicketOrder(supabase: SupabaseClient, code: string): Promise<TicketOrderRecord | null> {
  const { data, error } = await supabase.from("Order")
    .select("id, trackingCode, userId, paymentMethodId, accessTokenHash, customerName, customerEmail, customerPhone, serviceLocation, serviceAddress, slotStart, slotEnd, totalAmountIdr, skinNotes, status, createdAt, expiresAt")
    .eq("trackingCode", code.trim().toUpperCase()).maybeSingle();
  if (error) throw error;
  return data as TicketOrderRecord | null;
}

export async function buildBookingTicket(supabase: SupabaseClient, order: TicketOrderRecord): Promise<BookingTicket> {
  const [{ data: items, error: itemError }, { data: history, error: historyError }, { data: dbPkgs }, { data: method }] = await Promise.all([
    supabase.from("OrderItem").select("packageId, quantity, unitPriceIdr, unitDurationMinutes").eq("orderId", order.id),
    supabase.from("OrderStatusHistory").select("toStatus, note, createdAt").eq("orderId", order.id).order("createdAt", { ascending: true }),
    supabase.from("ServicePackage").select("id, nameId"),
    order.paymentMethodId
      ? supabase.from("PaymentMethod").select("code").eq("id", order.paymentMethodId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (itemError || historyError) throw itemError ?? historyError;
  const packageMap = new Map((dbPkgs?.length ? dbPkgs : servicePackages.map(pkg => ({ id: pkg.id, nameId: pkg.nameId }))).map(pkg => [pkg.id, pkg.nameId]));
  const payment = parsePaymentMeta(order.skinNotes, order.totalAmountIdr);
  return {
    code: order.trackingCode,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    serviceLocation: order.serviceLocation,
    serviceAddress: order.serviceAddress ?? undefined,
    eventDate: formatWibDate(order.slotStart),
    startTime: formatWibTime(order.slotStart),
    totalDurationMinutes: Math.max(30, Math.round((new Date(order.slotEnd).getTime() - new Date(order.slotStart).getTime()) / 60_000)),
    totalAmountIdr: order.totalAmountIdr,
    paymentMethodCode: method?.code ?? "QRIS_STUDIO",
    paymentScheme: payment.paymentScheme,
    payableNowIdr: payment.payableNowIdr,
    skinNotes: payment.cleanSkinNotes ?? undefined,
    status: order.status as BookingStatus,
    persistence: "database",
    items: (items ?? []).map(item => ({
      packageId: item.packageId,
      name: packageMap.get(item.packageId) ?? item.packageId,
      quantity: item.quantity,
      unitPriceIdr: item.unitPriceIdr,
      unitDurationMinutes: item.unitDurationMinutes,
    })),
    timeline: (history ?? []).map(entry => ({ status: entry.toStatus as BookingStatus, note: entry.note ?? "", createdAt: entry.createdAt })),
    createdAt: order.createdAt,
    expiresAt: order.expiresAt,
  };
}
