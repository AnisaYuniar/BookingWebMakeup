import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GuestPaymentClient } from "@/components/booking/GuestPaymentClient";
import { getAccountTicketDestination } from "@/lib/booking/guest-redirect";
import { getActivePaymentMethods } from "@/lib/booking/payment-methods";

export const metadata: Metadata = { title: "Pembayaran Tamu" };
export const dynamic = "force-dynamic";

export default async function GuestPaymentPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const normalized = code.trim().toUpperCase();
  const accountDestination = await getAccountTicketDestination(normalized);
  if (accountDestination) redirect(accountDestination);
  const paymentMethods = await getActivePaymentMethods().catch(() => []);
  return <GuestPaymentClient code={normalized} paymentMethods={paymentMethods} />;
}
