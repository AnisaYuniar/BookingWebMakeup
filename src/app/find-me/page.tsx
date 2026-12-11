import type { Metadata } from "next";
import { FindMeClient } from "@/components/pages/FindMeClient";

export const metadata: Metadata = {
  title: "Find Me & Lokasi Studio",
  description:
    "Temukan Studio Make Up by Nicha di Kedung Sentul RT 1 RW 4, Bujel, Kec. Mojoroto, Kota Kediri, Jawa Timur 64119 serta kontak langsung WhatsApp, Instagram, dan Email.",
  alternates: { canonical: "/find-me" },
};

export default function FindMePage() {
  return <FindMeClient />;
}
