import type { Metadata } from "next";
import { AboutClient } from "@/components/pages/AboutClient";

export const metadata: Metadata = {
  title: "Tentang Atelier",
  description:
    "Pelajari standar sterilisasi alat, persiapan kulit terukur, dan jam layanan harian di Make Up by Nicha atelier Jakarta.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return <AboutClient />;
}
