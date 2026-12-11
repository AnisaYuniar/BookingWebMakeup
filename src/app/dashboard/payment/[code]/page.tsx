import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { claimGuestTicketIfVerified } from "@/lib/booking/claim-guest-ticket";
import { buildBookingTicket, findTicketOrder } from "@/lib/booking/ticket-reader";
import { getActivePaymentMethods } from "@/lib/booking/payment-methods";
import { AccountPaymentClient } from "@/components/booking/AccountPaymentClient";

export const metadata: Metadata = { title: "Pembayaran Tiket" };
export const dynamic = "force-dynamic";

export default async function AccountPaymentPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const normalized = code.trim().toUpperCase();
  const ctx = await requireUser(`/dashboard/payment/${encodeURIComponent(normalized)}`);
  const supabase = getSupabaseAdmin();
  if (!supabase) return <p role="alert" className="p-8">Layanan pembayaran sedang tidak tersedia. Silakan coba lagi.</p>;
  let order = await findTicketOrder(supabase, normalized);
  if (order?.userId === null && await claimGuestTicketIfVerified(supabase, order, ctx)) {
    order = await findTicketOrder(supabase, normalized);
  }
  if (!order || order.userId !== ctx.user.id) notFound();
  const [ticket, paymentMethods] = await Promise.all([buildBookingTicket(supabase, order), getActivePaymentMethods().catch(() => [])]);
  return <AccountPaymentClient profile={ctx.profile} ticket={ticket} paymentMethods={paymentMethods} />;
}
