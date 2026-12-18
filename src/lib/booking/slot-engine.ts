import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { MAX_DAILY_PEOPLE } from "@/lib/cart/cart-logic";
export { BOOKING_SLOT_MINUTES } from "@/lib/cart/cart-logic";

export const HOME_SERVICE_TRAVEL_BUFFER = 30;
export const DEFAULT_OPEN_TIME = "03:00";
export const DEFAULT_CLOSE_TIME = "20:00";
const SLOT_STEP_MINUTES = 30;

export type WorkingScheduleInput = {
  isOpen: boolean;
  openTime: string;
  closeTime: string;
};

export type IntervalInput = {
  startAt: string | Date;
  endAt: string | Date;
};

export type SlotHoldInput = IntervalInput & {
  lockState: "HELD" | "CONFIRMED" | "RELEASED";
  expiresAt: string | Date;
  orderStatus?: string;
};

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function formatMinutes(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function getWibYmd(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  return {
    year: Number(parts.find((p) => p.type === "year")?.value ?? 2026),
    month: Number(parts.find((p) => p.type === "month")?.value ?? 1),
    day: Number(parts.find((p) => p.type === "day")?.value ?? 1),
  };
}

function formatYmd(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Returns WIB booking date window:
 * - minDate: H+1 (tomorrow; same-day booking disabled)
 * - maxDate: +1 calendar month from today (e.g. Dec 8 -> Jan 8)
 */
export function getBookingDateBounds(now: Date = new Date()): {
  today: string;
  minDate: string;
  maxDate: string;
} {
  const { year, month, day } = getWibYmd(now);
  const today = formatYmd(year, month, day);

  const minUtc = new Date(Date.UTC(year, month - 1, day + 1));
  const minDate = formatYmd(
    minUtc.getUTCFullYear(),
    minUtc.getUTCMonth() + 1,
    minUtc.getUTCDate(),
  );

  // Add 1 calendar month, clamping day to last day of target month if needed
  const targetMonthIndex = month; // 0-based next month (since `month` is 1-based)
  const lastDayOfNextMonth = new Date(
    Date.UTC(year, targetMonthIndex + 1, 0),
  ).getUTCDate();
  const maxUtc = new Date(
    Date.UTC(year, targetMonthIndex, Math.min(day, lastDayOfNextMonth)),
  );
  const maxDate = formatYmd(
    maxUtc.getUTCFullYear(),
    maxUtc.getUTCMonth() + 1,
    maxUtc.getUTCDate(),
  );

  return { today, minDate, maxDate };
}

export function isDateWithinBookingWindow(
  dateStr: string,
  now: Date = new Date(),
): boolean {
  const { minDate, maxDate } = getBookingDateBounds(now);
  return dateStr >= minDate && dateStr <= maxDate;
}

export function getWibDayOfWeek(dateStr: string): number {
  return new Date(`${dateStr}T12:00:00+07:00`).getUTCDay();
}

export type SlotUnavailableReason =
  | "BOOKED" | "BLOCKED" | "INSUFFICIENT_TIME" | "DAILY_QUOTA"
  | "CLOSED" | "OUT_OF_RANGE" | "PAST";

export type SlotOption = {
  time: string;
  available: boolean;
  reason: SlotUnavailableReason | null;
};

type SlotEvaluationInput = {
  date: string;
  totalMinutes: number;
  schedule: WorkingScheduleInput | null;
  blockedWindows: IntervalInput[];
  slotHolds: SlotHoldInput[];
  now?: Date;
  remainingQuota?: number;
  requestedPeople?: number;
  withinBookingWindow?: boolean;
};

export function computeSlotOptions(params: SlotEvaluationInput): SlotOption[] {
  const { date, totalMinutes, schedule, blockedWindows, slotHolds } = params;
  if (!schedule) return [];

  const openMinutes = toMinutes(schedule.openTime);
  const closeMinutes = toMinutes(schedule.closeTime);
  const nowMs = (params.now ?? new Date()).getTime();
  const activeBusyIntervals = [
    ...blockedWindows.map((b) => ({
      reason: "BLOCKED" as const,
      startMs: new Date(b.startAt).getTime(),
      endMs: new Date(b.endAt).getTime(),
    })),
    ...slotHolds
      .filter(
        (h) =>
          h.lockState === "CONFIRMED" ||
          (h.lockState === "HELD" && (
            new Date(h.expiresAt).getTime() > nowMs || h.orderStatus === "WAITING_VERIFICATION"
          )),
      )
      .map((h) => ({
        reason: "BOOKED" as const,
        startMs: new Date(h.startAt).getTime(),
        endMs: new Date(h.endAt).getTime(),
      })),
  ];

  const dayStartMs = new Date(`${date}T00:00:00+07:00`).getTime();
  const options: SlotOption[] = [];

  for (
    let startMin = openMinutes;
    startMin < closeMinutes;
    startMin += SLOT_STEP_MINUTES
  ) {
    const startMs = dayStartMs + startMin * 60_000;
    const endMs = startMs + totalMinutes * 60_000;

    const overlap = activeBusyIntervals.find(
      (busy) => busy.startMs < endMs && busy.endMs > startMs,
    );
    const reason: SlotUnavailableReason | null = params.withinBookingWindow === false
      ? "OUT_OF_RANGE"
      : !schedule.isOpen ? "CLOSED"
      : (params.remainingQuota ?? MAX_DAILY_PEOPLE) < Math.max(1, params.requestedPeople ?? 1) ? "DAILY_QUOTA"
      : startMs <= nowMs ? "PAST"
      : totalMinutes <= 0 || startMin + totalMinutes > closeMinutes ? "INSUFFICIENT_TIME"
      : overlap?.reason ?? null;
    options.push({ time: formatMinutes(startMin), available: reason === null, reason });
  }

  return options;
}

export function computeAvailableSlots(params: SlotEvaluationInput): string[] {
  return computeSlotOptions(params).filter(slot => slot.available).map(slot => slot.time);
}

export async function expireStaleHolds(): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  const nowIso = new Date().toISOString();
  const { data: staleHolds } = await supabase
    .from("SlotHold")
    .select("id, orderId")
    .eq("lockState", "HELD")
    .lt("expiresAt", nowIso);

  if (!staleHolds || staleHolds.length === 0) return;

  const { data: expirableOrders } = await supabase.from("Order")
    .select("id")
    .in("id", staleHolds.map((hold) => hold.orderId))
    .in("status", ["PENDING_PAYMENT", "PAYMENT_REJECTED"]);
  const orderIds = (expirableOrders ?? []).map((order) => order.id);
  if (orderIds.length === 0) return;
  const holdIds = staleHolds.filter((hold) => orderIds.includes(hold.orderId)).map((hold) => hold.id);

  await supabase
    .from("SlotHold")
    .update({ lockState: "RELEASED" })
    .in("id", holdIds);

  await supabase
    .from("Order")
    .update({ status: "EXPIRED", updatedAt: nowIso })
    .in("id", orderIds)
    .in("status", ["PENDING_PAYMENT", "PAYMENT_REJECTED"]);
}

export async function getAvailableSlotsForDate(
  date: string,
  totalMinutes: number,
  requestedPeople = 1,
): Promise<{
  isOpen: boolean;
  reason: "OK" | "OUT_OF_RANGE" | "CLOSED" | "FULL_BOOKED";
  remainingQuota: number;
  maxDailyPeople: number;
  slots: string[];
  slotOptions: SlotOption[];
}> {
  const now = new Date();
  const defaultSchedule = { isOpen: true, openTime: DEFAULT_OPEN_TIME, closeTime: DEFAULT_CLOSE_TIME };
  if (!isDateWithinBookingWindow(date, now)) {
    return {
      isOpen: false,
      reason: "OUT_OF_RANGE",
      remainingQuota: 0,
      maxDailyPeople: MAX_DAILY_PEOPLE,
      slots: [],
      slotOptions: computeSlotOptions({ date, totalMinutes, schedule: defaultSchedule, blockedWindows: [], slotHolds: [], now, withinBookingWindow: false }),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new Error("Availability storage unavailable");
  }

  const dayOfWeek = getWibDayOfWeek(date);
  const dayStartIso = new Date(`${date}T00:00:00+07:00`).toISOString();
  const dayEndIso = new Date(`${date}T23:59:59+07:00`).toISOString();

  const [scheduleResult, blockedResult, holdsResult] =
    await Promise.all([
      supabase
        .from("WorkingSchedule")
        .select("isOpen, openTime, closeTime")
        .eq("dayOfWeek", dayOfWeek)
        .maybeSingle(),
      supabase
        .from("BlockedWindow")
        .select("startAt, endAt")
        .lt("startAt", dayEndIso)
        .gt("endAt", dayStartIso),
      supabase
        .from("SlotHold")
        .select("orderId, startAt, endAt, lockState, expiresAt")
        .in("lockState", ["HELD", "CONFIRMED"])
        .lt("startAt", dayEndIso)
        .gt("endAt", dayStartIso),
    ]);
  if (scheduleResult.error || blockedResult.error || holdsResult.error) {
    throw new Error("Availability storage unavailable");
  }
  const schedule = scheduleResult.data;
  const blocked = blockedResult.data;
  const holds = holdsResult.data;

  const effectiveSchedule: WorkingScheduleInput = schedule ?? {
    isOpen: true,
    openTime: DEFAULT_OPEN_TIME,
    closeTime: DEFAULT_CLOSE_TIME,
  };

  if (!effectiveSchedule.isOpen) {
    return {
      isOpen: false,
      reason: "CLOSED",
      remainingQuota: 0,
      maxDailyPeople: MAX_DAILY_PEOPLE,
      slots: [],
      slotOptions: computeSlotOptions({ date, totalMinutes, schedule: effectiveSchedule, blockedWindows: [], slotHolds: [], now }),
    };
  }

  const nowMs = now.getTime();
  const expiredHoldOrderIds = (holds ?? [])
    .filter(h => h.lockState === "HELD" && new Date(h.expiresAt).getTime() <= nowMs)
    .map(h => h.orderId);
  let waitingOrderIds = new Set<string>();
  if (expiredHoldOrderIds.length > 0) {
    const orderResult = await supabase.from("Order")
      .select("id, status")
      .in("id", expiredHoldOrderIds);
    if (orderResult.error) throw new Error("Availability storage unavailable");
    waitingOrderIds = new Set((orderResult.data ?? [])
      .filter(order => order.status === "WAITING_VERIFICATION")
      .map(order => order.id));
  }
  const holdsWithStatus = (holds ?? []).map(h => ({
    ...h,
    orderStatus: waitingOrderIds.has(h.orderId) ? "WAITING_VERIFICATION" : undefined,
  }));
  const activeHolds = holdsWithStatus.filter(
    (h) =>
      h.lockState === "CONFIRMED" ||
      (h.lockState === "HELD" && (
        new Date(h.expiresAt).getTime() > nowMs || h.orderStatus === "WAITING_VERIFICATION"
      )),
  );

  let bookedPeople = 0;
  const activeOrderIds = activeHolds.map((h) => h.orderId);
  if (activeOrderIds.length > 0) {
    const [itemsResult, packagesResult] = await Promise.all([
      supabase
        .from("OrderItem")
        .select("packageId, quantity")
        .in("orderId", activeOrderIds),
      supabase.from("ServicePackage").select("id, isAddOn"),
    ]);
    if (itemsResult.error || packagesResult.error) throw new Error("Availability storage unavailable");
    const orderItems = itemsResult.data;
    const pkgFlags = packagesResult.data;

    const addOnSet = new Set(
      (pkgFlags ?? []).filter((p) => p.isAddOn).map((p) => p.id),
    );
    bookedPeople = (orderItems ?? []).reduce(
      (sum, item) =>
        addOnSet.has(item.packageId) ? sum : sum + (item.quantity ?? 0),
      0,
    );
  }

  const remainingQuota = Math.max(0, MAX_DAILY_PEOPLE - bookedPeople);
  const slotOptions = computeSlotOptions({
    date,
    totalMinutes,
    schedule: effectiveSchedule,
    blockedWindows: (blocked ?? []) as IntervalInput[],
    slotHolds: activeHolds as SlotHoldInput[],
    now,
    remainingQuota,
    requestedPeople,
  });
  const slots = slotOptions.filter(slot => slot.available).map(slot => slot.time);

  return {
    isOpen: true,
    reason: slots.length === 0 ? "FULL_BOOKED" : "OK",
    remainingQuota,
    maxDailyPeople: MAX_DAILY_PEOPLE,
    slots,
    slotOptions,
  };
}
