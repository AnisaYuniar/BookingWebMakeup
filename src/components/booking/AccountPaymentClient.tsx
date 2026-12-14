"use client";

import { usePageTransition } from "@/components/transitions/context";

import Link from "@/components/transitions/TransitionLink";
import { useRouter } from "next/navigation";
import { Bank, ClockCounterClockwise, House, ListChecks, ShoppingBagOpen, Ticket } from "@phosphor-icons/react";
import type { UserProfile } from "@/lib/auth/session";
import type { BookingTicket } from "@/lib/booking/tickets";
import { useLocale } from "@/lib/i18n/context";
import { PanelSideNavShell } from "@/components/panel/PanelSideNavShell";
import { BookingTicketSummary } from "@/components/booking/BookingTicketSummary";
import { PaymentCheckout, type PaymentMethodOption } from "@/components/booking/PaymentCheckout";

export function AccountPaymentClient({ profile, ticket, paymentMethods }: {
  profile: UserProfile;
  ticket: BookingTicket;
  paymentMethods: PaymentMethodOption[];
}) {
  const { locale } = useLocale();
  const id = locale === "id";
  const router = useRouter();
  const { navigate } = usePageTransition();
  const bookingsHref = "/dashboard?view=bookings";
  async function signOut() {
    const { createClient } = await import("@/utils/supabase/client");
    await createClient().auth.signOut();
    await navigate("/login");
    router.refresh();
  }
  return (
    <PanelSideNavShell
      brandHref="/"
      consoleLabel={id ? "Panel User" : "Client Console"}
      navAriaLabel={id ? "Panel Klien" : "Client Panel"}
      mobileTitle={id ? "Pembayaran Tiket" : "Ticket Payment"}
      profile={profile}
      items={[
        { id: "overview", label: id ? "Ringkasan & Progres" : "Overview & Progress", href: "/dashboard", icon: <ListChecks size={20} />, active: false },
        { id: "bookings", label: id ? "Booking Saya" : "My Bookings", href: bookingsHref, icon: <Ticket size={20} />, active: true },
        { id: "history", label: id ? "Riwayat" : "History", href: "/dashboard?view=history", icon: <ClockCounterClockwise size={20} />, active: false },
        { id: "billing", label: id ? "Rekening Pembayaran" : "Payment Accounts", href: "/dashboard?view=billing", icon: <Bank size={20} />, active: false },
      ]}
      primaryAction={{ href: "/dashboard?view=packages", label: id ? "Pilih Paket & Book" : "Book Packages", icon: <ShoppingBagOpen size={20} /> }}
      secondaryLinks={[{ href: "/", label: id ? "Kembali ke Landing" : "Back to Landing", icon: <House size={18} /> }]}
      onSignOut={signOut}
    >
      <div className="mb-7"><p className="font-mono text-[11px] uppercase tracking-widest text-accent">{id ? "Panel klien / Pembayaran" : "Client panel / Payment"}</p><h2 className="mt-2 font-serif text-3xl text-ink">{id ? "Selesaikan Pembayaran" : "Complete Payment"}</h2><Link href={bookingsHref} className="mt-3 inline-block text-sm text-accent underline">{id ? "Kembali ke Booking Saya" : "Back to My Bookings"}</Link></div>
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.85fr)] lg:items-start">
        <BookingTicketSummary ticket={ticket} />
        <section className="rounded-2xl border border-hairline bg-elevated p-5 md:p-7"><PaymentCheckout key={ticket.code} ticket={ticket} methods={paymentMethods} onSuccess={() => { void navigate(bookingsHref).then(() => router.refresh()); }} /></section>
      </div>
    </PanelSideNavShell>
  );
}
