import { getAuthContext } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { claimGuestTicketIfVerified } from "@/lib/booking/claim-guest-ticket";
import { findTicketOrder } from "@/lib/booking/ticket-reader";

export async function getAccountTicketDestination(code: string): Promise<string | null> {
  const ctx = await getAuthContext().catch(() => null);
  const supabase = getSupabaseAdmin();
  if (!ctx || ctx.role !== "CLIENT" || !supabase) return null;
  const order = await findTicketOrder(supabase, code).catch(() => null);
  if (!order) return null;
  if (order.userId === null) {
    const claimed = await claimGuestTicketIfVerified(supabase, order, ctx).catch(() => false);
    if (!claimed) return null;
  } else if (order.userId !== ctx.user.id) {
    return null;
  }
  return order.status === "PENDING_PAYMENT" || order.status === "PAYMENT_REJECTED"
    ? `/dashboard/payment/${encodeURIComponent(order.trackingCode)}`
    : "/dashboard?view=bookings";
}
