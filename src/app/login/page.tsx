import type { Metadata } from "next";
import { LoginClient } from "@/components/pages/LoginClient";

export const metadata: Metadata = {
  title: "My Bookings & Akun Klien",
  description:
    "Masuk atau daftar akun klien Make Up by Nicha untuk menyinkronkan profil reservasi dan memantau tiket sesi makeup Anda.",
  alternates: { canonical: "/login" },
};

export default function LoginPage() {
  return <LoginClient />;
}
