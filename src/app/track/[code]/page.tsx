import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GuestTicketClient } from "@/components/booking/GuestTicketClient";
import { getAccountTicketDestination } from "@/lib/booking/guest-redirect";

export const metadata: Metadata = { title: "Status Tiket" };
export const dynamic = "force-dynamic";

export default async function TrackCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const normalized = code.trim().toUpperCase();
  const accountDestination = await getAccountTicketDestination(normalized);
  if (accountDestination) redirect(accountDestination);
  return <GuestTicketClient code={normalized} mode="track" />;
}
