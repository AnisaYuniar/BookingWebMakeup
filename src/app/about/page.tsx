import type { Metadata } from "next";
import { AboutClient } from "@/components/pages/AboutClient";

export const metadata: Metadata = {
  title: "Tentang Atelier",
  description:
    "Kenali Nicha Elara, standar sterilisasi alat, persiapan kulit terukur, dan pendekatan tata rias di Make Up by Nicha Kediri.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return <AboutClient />;
}
