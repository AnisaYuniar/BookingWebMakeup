import type { Metadata } from "next";
import { TrackShellClient } from "@/components/pages/TrackShellClient";

export const metadata: Metadata = {
  title: "Lacak Tiket",
  description:
    "Pantau status tiket reservasi booking dan verifikasi pembayaran transfer Anda di Make Up by Nicha.",
  alternates: { canonical: "/track" },
};

export default function TrackPage() {
  return <TrackShellClient />;
}
