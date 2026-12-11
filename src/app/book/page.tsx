import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BookShellClient } from "@/components/pages/BookShellClient";
import { BookPanelLayout } from "@/components/booking/BookPanelLayout";
import { GuestCheckoutLayout } from "@/components/booking/GuestCheckoutLayout";
import { LegacyBookRedirect } from "@/components/booking/LegacyBookRedirect";
import { getAccountTicketDestination } from "@/lib/booking/guest-redirect";
import { getAuthContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Reservasi Jadwal",
  description:
    "Ringkasan keranjang paket rias dan alur reservasi slot waktu satu tanggal di Make Up by Nicha.",
  alternates: { canonical: "/book" },
};

export const dynamic = "force-dynamic";

export default async function BookPage({ searchParams }: { searchParams: Promise<{ code?: string | string[]; token?: string | string[] }> }) {
  const query = await searchParams;
  const code = typeof query.code === "string" ? query.code.trim().toUpperCase() : "";
  if (code) {
    const accountDestination = await getAccountTicketDestination(code);
    if (accountDestination) redirect(accountDestination);
    return <LegacyBookRedirect code={code} token={typeof query.token === "string" ? query.token : null} />;
  }
  let context;
  try {
    context = await getAuthContext();
  } catch {
    return <GuestCheckoutLayout><section role="alert" className="mx-auto max-w-xl rounded-2xl border border-accent/40 bg-elevated p-6 md:p-10"><h1 className="font-serif text-3xl text-ink">Layanan reservasi belum tersedia</h1><p className="mt-3 text-sm text-muted">Sesi akun belum dapat diperiksa. Silakan coba lagi sebelum memilih jadwal.</p><a href="/book" className="mt-6 inline-flex rounded-full bg-accent px-5 py-3 text-sm font-medium text-on-accent">Coba lagi</a></section></GuestCheckoutLayout>;
  }
  if (context?.role === "CLIENT") {
    return <BookPanelLayout><BookShellClient variant="account" /></BookPanelLayout>;
  }
  return <GuestCheckoutLayout><BookShellClient variant="guest" /></GuestCheckoutLayout>;
}
