import type { Metadata } from "next";
import { BookShellClient } from "@/components/pages/BookShellClient";

export const metadata: Metadata = {
  title: "Reservasi Jadwal",
  description:
    "Ringkasan keranjang paket rias dan alur reservasi slot waktu satu tanggal di Make Up by Nicha.",
  alternates: { canonical: "/book" },
};

export default function BookPage() {
  return <BookShellClient />;
}
