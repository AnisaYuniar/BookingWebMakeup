import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: "Admin Panel",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireAdmin("/admin");
  const supabase = getSupabaseAdmin();

  let waitingOrdersCount = 0;
  if (supabase) {
    const { count } = await supabase
      .from("Order")
      .select("id", { count: "exact", head: true })
      .eq("status", "WAITING_VERIFICATION");
    waitingOrdersCount = count ?? 0;
  }

  return (
    <AdminShell profile={ctx.profile} waitingOrdersCount={waitingOrdersCount}>
      {children}
    </AdminShell>
  );
}
