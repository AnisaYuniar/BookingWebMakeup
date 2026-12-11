import { AdminOverview, type QueueEntry } from "@/components/admin/AdminOverview";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { parsePaymentMeta } from "@/lib/booking/payment-scheme";
import {
  getWibTodayKey,
  type CalendarBlockedRange,
  type CalendarSessionEntry,
  type CalendarWorkingDay,
} from "@/lib/panel/panel-helpers";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const supabase = getSupabaseAdmin();
  const todayKey = getWibTodayKey();

  let waitingCount = 0;
  let pendingCount = 0;
  let todaySessionsCount = 0;
  let monthlyRevenueIdr = 0;
  let queue: QueueEntry[] = [];
  let calendarSessions: CalendarSessionEntry[] = [];
  let schedules: CalendarWorkingDay[] = [];
  let blockedWindows: CalendarBlockedRange[] = [];

  if (supabase) {
    const dayStart = Date.parse(`${todayKey}T00:00:00+07:00`);
    const dayEnd = dayStart + 24 * 60 * 60 * 1000;
    const startOfMonth = `${todayKey.slice(0, 7)}-01T00:00:00+07:00`;
    const calStartIso = new Date(dayStart - 45 * 24 * 60 * 60 * 1000).toISOString();
    const calEndIso = new Date(dayStart + 120 * 24 * 60 * 60 * 1000).toISOString();

    const [
      { data: orders },
      { data: monthOrders },
      { data: calendarOrderRows },
      { data: pkgRows },
      { data: schedRows },
      { data: blockRows },
    ] = await Promise.all([
      supabase
        .from("Order")
        .select(
          "id, trackingCode, customerName, status, slotStart, totalAmountIdr",
        )
        .order("createdAt", { ascending: false })
        .limit(100),
      supabase
        .from("Order")
        .select("totalAmountIdr")
        .in("status", ["VERIFIED_PAID", "COMPLETED"])
        .gte("createdAt", startOfMonth),
      supabase
        .from("Order")
        .select(
          "id, trackingCode, customerName, status, slotStart, slotEnd, serviceLocation, totalAmountIdr, skinNotes",
        )
        .gte("slotStart", calStartIso)
        .lte("slotStart", calEndIso)
        .order("slotStart", { ascending: true })
        .limit(300),
      supabase.from("ServicePackage").select("id, nameId, isAddOn"),
      supabase
        .from("WorkingSchedule")
        .select("dayOfWeek, isOpen, openTime, closeTime")
        .order("dayOfWeek", { ascending: true }),
      supabase
        .from("BlockedWindow")
        .select("id, startAt, endAt, reason")
        .order("startAt", { ascending: true }),
    ]);

    const allOrders = orders ?? [];
    waitingCount = allOrders.filter(
      (o) => o.status === "WAITING_VERIFICATION",
    ).length;
    pendingCount = allOrders.filter(
      (o) => o.status === "PENDING_PAYMENT",
    ).length;
    todaySessionsCount = allOrders.filter(
      (o) =>
        o.status === "VERIFIED_PAID" &&
        Date.parse(o.slotStart) >= dayStart &&
        Date.parse(o.slotStart) < dayEnd,
    ).length;
    monthlyRevenueIdr = (monthOrders ?? []).reduce(
      (sum, row) => sum + (row.totalAmountIdr ?? 0),
      0,
    );
    queue = allOrders
      .filter((o) =>
        [
          "WAITING_VERIFICATION",
          "PENDING_PAYMENT",
          "PAYMENT_REJECTED",
        ].includes(o.status),
      )
      .sort(
        (a, b) =>
          Number(b.status === "WAITING_VERIFICATION") -
          Number(a.status === "WAITING_VERIFICATION"),
      )
      .slice(0, 8);

    schedules = (schedRows ?? []) as CalendarWorkingDay[];
    blockedWindows = (blockRows ?? []) as CalendarBlockedRange[];

    const pkgMap = new Map(
      (pkgRows ?? []).map((p) => [
        p.id,
        { nameId: p.nameId, isAddOn: Boolean(p.isAddOn) },
      ]),
    );

    const calOrders = calendarOrderRows ?? [];
    const calOrderIds = calOrders.map((o) => o.id);
    const itemsByOrder = new Map<
      string,
      Array<{ packageId: string; quantity: number }>
    >();

    if (calOrderIds.length > 0) {
      const { data: itemRows } = await supabase
        .from("OrderItem")
        .select("orderId, packageId, quantity")
        .in("orderId", calOrderIds);

      for (const item of itemRows ?? []) {
        const list = itemsByOrder.get(item.orderId) ?? [];
        list.push({ packageId: item.packageId, quantity: item.quantity });
        itemsByOrder.set(item.orderId, list);
      }
    }

    calendarSessions = calOrders.map((order) => {
      const items = itemsByOrder.get(order.id) ?? [];
      const nonAddOnQty = items.reduce((sum, item) => {
        const pkg = pkgMap.get(item.packageId);
        return pkg?.isAddOn ? sum : sum + item.quantity;
      }, 0);
      const packageSummary =
        items
          .map(
            (item) =>
              `${item.quantity}x ${pkgMap.get(item.packageId)?.nameId ?? item.packageId}`,
          )
          .join(", ") || "Makeup Session";
      const paymentMeta = parsePaymentMeta(order.skinNotes, order.totalAmountIdr);

      return {
        id: order.id,
        trackingCode: order.trackingCode,
        customerName: order.customerName,
        status: order.status,
        slotStart: order.slotStart,
        slotEnd: order.slotEnd,
        serviceLocation:
          order.serviceLocation === "HOME_SERVICE" ? "HOME_SERVICE" : "STUDIO",
        totalAmountIdr: order.totalAmountIdr,
        paymentScheme: paymentMeta.paymentScheme,
        peopleCount: Math.max(1, nonAddOnQty),
        packageSummary,
      };
    });
  }

  return (
    <AdminOverview
      todayKey={todayKey}
      queue={queue}
      waiting={waitingCount}
      pending={pendingCount}
      sessions={todaySessionsCount}
      revenue={monthlyRevenueIdr}
      calendarSessions={calendarSessions}
      schedules={schedules}
      blockedWindows={blockedWindows}
    />
  );
}
