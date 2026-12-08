import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { formatIdr } from "@/lib/format";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const supabase = getSupabaseAdmin();

  let waitingCount = 0;
  let pendingCount = 0;
  let todaySessionsCount = 0;
  let monthlyRevenueIdr = 0;
  let queue: {
    id: string;
    trackingCode: string;
    customerName: string;
    status: string;
    slotStart: string;
    totalAmountIdr: number;
  }[] = [];

  if (supabase) {
    const now = new Date();
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
    const todayDate = now.toISOString().slice(0, 10);
    const dayStart = `${todayDate}T00:00:00+07:00`;
    const dayEnd = `${todayDate}T23:59:59+07:00`;

    const [{ data: orders }, { data: monthOrders }] = await Promise.all([
      supabase
        .from("Order")
        .select("id, trackingCode, customerName, status, slotStart, totalAmountIdr")
        .order("createdAt", { ascending: false })
        .limit(100),
      supabase
        .from("Order")
        .select("totalAmountIdr")
        .in("status", ["VERIFIED_PAID", "COMPLETED"])
        .gte("createdAt", startOfMonth),
    ]);

    const allOrders = orders ?? [];
    waitingCount = allOrders.filter((o) => o.status === "WAITING_VERIFICATION").length;
    pendingCount = allOrders.filter((o) => o.status === "PENDING_PAYMENT").length;
    todaySessionsCount = allOrders.filter(
      (o) =>
        o.status === "VERIFIED_PAID" &&
        o.slotStart >= dayStart &&
        o.slotStart <= dayEnd,
    ).length;
    monthlyRevenueIdr = (monthOrders ?? []).reduce(
      (sum, row) => sum + (row.totalAmountIdr ?? 0),
      0,
    );
    queue = allOrders
      .filter((o) =>
        ["WAITING_VERIFICATION", "PENDING_PAYMENT", "PAYMENT_REJECTED"].includes(o.status),
      )
      .slice(0, 8);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
            Operational Summary
          </p>
          <h1 className="mt-2 text-2xl font-medium tracking-[-0.02em] text-ink md:text-3xl">
            Ringkasan Operasional Nicha
          </h1>
        </div>
        <Link
          href="/admin/orders"
          className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-on-accent hover:bg-accent-hover"
        >
          <span>Kelola Antrean Order</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-hairline bg-elevated p-5">
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-muted">
            Waiting Verification
          </p>
          <p className="mt-3 font-mono text-3xl font-semibold tabular-nums text-accent">
            {waitingCount}
          </p>
        </div>

        <div className="border border-hairline bg-elevated p-5">
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-muted">
            Pending Payment
          </p>
          <p className="mt-3 font-mono text-3xl font-semibold tabular-nums text-ink">
            {pendingCount}
          </p>
        </div>

        <div className="border border-hairline bg-elevated p-5">
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-muted">
            Jadwal Hari Ini
          </p>
          <p className="mt-3 font-mono text-3xl font-semibold tabular-nums text-ink">
            {todaySessionsCount}
          </p>
        </div>

        <div className="border border-hairline bg-elevated p-5">
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-muted">
            Pendapatan Bulan Ini
          </p>
          <p className="mt-3 font-mono text-2xl font-semibold tabular-nums text-ink">
            {formatIdr(monthlyRevenueIdr)}
          </p>
        </div>
      </div>

      <div className="border border-hairline bg-elevated">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <h2 className="font-mono text-xs uppercase tracking-[0.12em] text-ink">
            Antrean Order Terbaru
          </h2>
          <Link href="/admin/orders" className="font-mono text-xs text-accent hover:underline">
            Lihat Semua
          </Link>
        </div>

        {queue.length === 0 ? (
          <p className="p-6 text-sm text-muted">
            Belum ada order aktif yang menunggu verifikasi saat ini.
          </p>
        ) : (
          <div className="divide-y divide-hairline">
            {queue.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div>
                  <p className="font-mono text-sm font-semibold text-ink">
                    {item.trackingCode} &middot; {item.customerName}
                  </p>
                  <p className="mt-0.5 font-mono text-xs tabular-nums text-muted">
                    {new Intl.DateTimeFormat("id-ID", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Asia/Jakarta",
                    }).format(new Date(item.slotStart))}{" "}
                    WIB
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-mono text-xs tabular-nums text-ink">
                    {formatIdr(item.totalAmountIdr)}
                  </span>
                  <span className="rounded-full border border-hairline bg-surface px-3 py-1 font-mono text-[11px]">
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
