import type { Metadata } from "next";
import { TrackSearch } from "@/components/tracking/TrackSearch";

export const metadata: Metadata = { title: "Lacak Tiket" };
export default function TrackPage() {
  return <TrackSearch />;
}
