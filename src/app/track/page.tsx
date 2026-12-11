import type { Metadata } from "next";
import { GuestTrackSearch } from "@/components/booking/GuestTicketClient";

export const metadata: Metadata = { title: "Lacak Tiket" };
export default function TrackPage() {
  return <GuestTrackSearch />;
}
