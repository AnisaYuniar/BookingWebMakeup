import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { PaymentMethodOption } from "@/components/booking/PaymentCheckout";

export async function getActivePaymentMethods(): Promise<PaymentMethodOption[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];
  const { data, error } = await supabase.from("PaymentMethod")
    .select("code, nameId, nameEn, bankName, accountNumber, accountHolder, instructionsId, instructionsEn")
    .eq("isActive", true)
    .order("sortOrder", { ascending: true });
  if (error) throw error;
  return data ?? [];
}
