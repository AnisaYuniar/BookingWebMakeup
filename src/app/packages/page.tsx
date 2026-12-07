import type { Metadata } from "next";
import { PackagesCatalogClient } from "@/components/pages/PackagesCatalogClient";

export const metadata: Metadata = {
  title: "Paket & Harga",
  description:
    "Daftar harga tetap IDR, estimasi durasi pengerjaan, dan jeda persiapan untuk paket bridal, wisuda, editorial, serta bridesmaid.",
  alternates: { canonical: "/packages" },
};

export default function PackagesPage() {
  return <PackagesCatalogClient />;
}
