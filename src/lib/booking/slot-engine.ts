import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const HOME_SERVICE_TRAVEL_BUFFER = 30;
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

export function getWibDayOfWeek(dateStr: string): number {
  return new Date(`${dateStr}T12:00:00+07:00`).getUTCDay();
}

export function computeAvailableSlots(params: {
  date: string;
  totalMinutes: number;
  schedule: WorkingScheduleInput | null;
  blockedWindows: IntervalInput[];
  slotHolds: SlotHoldInput[];
  now?: Date;
}): string[] {
  const { date, totalMinutes, schedule, blockedWindows, slotHolds } = params;
  if (!schedule || !schedule.isOpen || totalMinutes <= 0) {
    return [];
  }

  const openMinutes = toMinutes(schedule.openTime);
  const closeMinutes = toMinutes(schedule.closeTime);
  if (openMinutes + totalMinutes > closeMinutes) {
    return [];
  }

  const nowMs = (params.now ?? new Date()).getTime();
  const activeBusyIntervals = [
    ...blockedWindows.map((b) => ({
      startMs: new Date(b.startAt).getTime(),
      endMs: new Date(b.endAt).getTime(),
    })),
    ...slotHolds
      .filter(
        (h) =>
          h.lockState === "CONFIRMED" ||
          (h.lockState === "HELD" && new Date(h.expiresAt).getTime() > nowMs),
      )
      .map((h) => ({
        startMs: new Date(h.startAt).getTime(),
        endMs: new Date(h.endAt).getTime(),
      })),
  ];

  const dayStartMs = new Date(`${date}T00:00:00+07:00`).getTime();
  const available: string[] = [];

  for (
    let startMin = openMinutes;
    startMin + totalMinutes <= closeMinutes;
    startMin += SLOT_STEP_MINUTES
  ) {
    const startMs = dayStartMs + startMin * 60_000;
    const endMs = startMs + totalMinutes * 60_000;

    if (startMs <= nowMs) continue;

    const overlaps = activeBusyIntervals.some(
      (busy) => busy.startMs < endMs && busy.endMs > startMs,
    );
    if (!overlaps) {
      available.push(formatMinutes(startMin));
    }
  }

  return available;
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

  const holdIds = staleHolds.map((h) => h.id);
  const orderIds = staleHolds.map((h) => h.orderId);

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
): Promise<{ isOpen: boolean; slots: string[] }> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const fallback = computeAvailableSlots({
      date,
      totalMinutes,
      schedule: { isOpen: true, openTime: "05:00", closeTime: "20:00" },
      blockedWindows: [],
      slotHolds: [],
    });
    return { isOpen: true, slots: fallback };
  }

  const dayOfWeek = getWibDayOfWeek(date);
  const dayStartIso = new Date(`${date}T00:00:00+07:00`).toISOString();
  const dayEndIso = new Date(`${date}T23:59:59+07:00`).toISOString();

  const [{ data: schedule }, { data: blocked }, { data: holds }] =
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
        .select("startAt, endAt, lockState, expiresAt")
        .in("lockState", ["HELD", "CONFIRMED"])
        .lt("startAt", dayEndIso)
        .gt("endAt", dayStartIso),
    ]);

  const effectiveSchedule: WorkingScheduleInput = schedule ?? {
    isOpen: true,
    openTime: "05:00",
    closeTime: "20:00",
  };

  const slots = computeAvailableSlots({
    date,
    totalMinutes,
    schedule: effectiveSchedule,
    blockedWindows: (blocked ?? []) as IntervalInput[],
    slotHolds: (holds ?? []) as SlotHoldInput[],
  });

  return { isOpen: effectiveSchedule.isOpen, slots };
}
