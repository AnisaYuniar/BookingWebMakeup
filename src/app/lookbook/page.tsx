import type { Metadata } from "next";
import { LookbookCatalogClient } from "@/components/pages/LookbookCatalogClient";

export const metadata: Metadata = {
  title: "Arsip Lookbook",
  description:
    "Eksplorasi arsip lookbook riasan bridal, wisuda, editorial, dan party dari Make Up by Nicha lengkap dengan estimasi durasi.",
  alternates: { canonical: "/lookbook" },
};

export default function LookbookPage() {
  return <LookbookCatalogClient />;
}
