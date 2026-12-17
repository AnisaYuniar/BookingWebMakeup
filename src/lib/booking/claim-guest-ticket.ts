import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthContext } from "@/lib/auth/session";
import type { TicketOrderRecord } from "@/lib/booking/ticket-reader";

export async function claimGuestTicketIfVerified(
  supabase: SupabaseClient,
  order: Pick<TicketOrderRecord, "userId" | "trackingCode" | "customerEmail">,
  context: AuthContext,
): Promise<boolean> {
  const verifiedEmail = context.user.email?.trim().toLowerCase();
  const isAutoConfirmed = Boolean(context.user.app_metadata?.auto_confirmed);
  if (
    order.userId !== null ||
    isAutoConfirmed ||
    !context.user.email_confirmed_at ||
    !verifiedEmail ||
    order.customerEmail.toLowerCase() !== verifiedEmail
  ) {
    return false;
  }
  const { data, error } = await supabase.from("Order")
    .update({ userId: context.user.id, updatedAt: new Date().toISOString() })
    .is("userId", null)
    .eq("trackingCode", order.trackingCode)
    .eq("customerEmail", order.customerEmail)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}
