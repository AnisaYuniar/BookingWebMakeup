import { MAX_DAILY_PEOPLE } from "@/lib/cart/cart-logic";
import type { PaymentScheme } from "@/lib/booking/payment-scheme";

export type TicketStepKey = "CREATED" | "PAYMENT" | "VERIFICATION" | "CONFIRMED";

export type TicketStepState =
  | "done"
  | "current"
  | "warning"
  | "upcoming"
  | "cancelled";

export type TicketProgressStep = {
  key: TicketStepKey;
  labelId: string;
  labelEn: string;
  state: TicketStepState;
};

export type TicketProgressInfo = {
  steps: TicketProgressStep[];
  percent: number;
  isTerminalNegative: boolean;
  needsUpload: boolean;
  nextActionId: string;
  nextActionEn: string;
};

export function getTicketProgressState(status: string): TicketProgressInfo {
  const baseLabels: Record<TicketStepKey, { id: string; en: string }> = {
    CREATED: { id: "Pesanan Dibuat", en: "Order Created" },
    PAYMENT: { id: "Pembayaran & Bukti", en: "Payment & Proof" },
    VERIFICATION: { id: "Verifikasi Admin", en: "Admin Review" },
    CONFIRMED: { id: "Terkonfirmasi", en: "Confirmed" },
  };

  const makeSteps = (
    states: [TicketStepState, TicketStepState, TicketStepState, TicketStepState],
    confirmedLabel?: { id: string; en: string },
  ): TicketProgressStep[] => {
    const keys: TicketStepKey[] = [
      "CREATED",
      "PAYMENT",
      "VERIFICATION",
      "CONFIRMED",
    ];
    return keys.map((key, idx) => {
      const label =
        key === "CONFIRMED" && confirmedLabel ? confirmedLabel : baseLabels[key];
      return {
        key,
        labelId: label.id,
        labelEn: label.en,
        state: states[idx],
      };
    });
  };

  switch (status) {
    case "PENDING_PAYMENT":
      return {
        steps: makeSteps(["done", "current", "upcoming", "upcoming"]),
        percent: 33,
        isTerminalNegative: false,
        needsUpload: true,
        nextActionId:
          "Selesaikan pembayaran (DP 50% atau lunas) dan unggah foto bukti transfer sebelum batas hold slot berakhir.",
        nextActionEn:
          "Complete payment (50% deposit or full) and upload your transfer receipt before the slot hold expires.",
      };
    case "PAYMENT_REJECTED":
      return {
        steps: makeSteps(["done", "warning", "upcoming", "upcoming"]),
        percent: 33,
        isTerminalNegative: false,
        needsUpload: true,
        nextActionId:
          "Bukti sebelumnya ditolak admin. Periksa catatan penolakan lalu unggah ulang bukti pembayaran yang jelas.",
        nextActionEn:
          "Previous proof was rejected. Review the admin note and upload a clear replacement receipt.",
      };
    case "WAITING_VERIFICATION":
      return {
        steps: makeSteps(["done", "done", "current", "upcoming"]),
        percent: 68,
        isTerminalNegative: false,
        needsUpload: false,
        nextActionId:
          "Bukti pembayaran sudah diterima. Admin sedang memverifikasi transaksi dan mengunci slot jadwal Anda.",
        nextActionEn:
          "Payment proof received. Admin is verifying your transfer and locking in your appointment slot.",
      };
    case "VERIFIED_PAID":
      return {
        steps: makeSteps(["done", "done", "done", "done"]),
        percent: 100,
        isTerminalNegative: false,
        needsUpload: false,
        nextActionId:
          "Slot Anda resmi terkunci! Datang tepat waktu atau siapkan ruang rias sebelum sesi dimulai.",
        nextActionEn:
          "Your slot is officially confirmed! Please arrive on time or prepare your dressing space before the session.",
      };
    case "COMPLETED":
      return {
        steps: makeSteps(["done", "done", "done", "done"], {
          id: "Sesi Selesai",
          en: "Session Done",
        }),
        percent: 100,
        isTerminalNegative: false,
        needsUpload: false,
        nextActionId:
          "Terima kasih telah mempercayakan momen spesial Anda bersama Make Up by Nicha.",
        nextActionEn:
          "Thank you for trusting Make Up by Nicha for your special occasion.",
      };
    case "EXPIRED":
      return {
        steps: makeSteps(["done", "cancelled", "upcoming", "upcoming"], {
          id: "Kedaluwarsa",
          en: "Expired",
        }),
        percent: 25,
        isTerminalNegative: true,
        needsUpload: false,
        nextActionId:
          "Batas waktu pembayaran telah berakhir sehingga hold slot dilepas otomatis. Anda dapat membuat reservasi baru.",
        nextActionEn:
          "The payment hold window expired and the slot was released. You can create a new booking anytime.",
      };
    case "CANCELLED":
    default:
      return {
        steps: makeSteps(["done", "cancelled", "upcoming", "upcoming"], {
          id: "Dibatalkan",
          en: "Cancelled",
        }),
        percent: 25,
        isTerminalNegative: true,
        needsUpload: false,
        nextActionId:
          "Pesanan ini telah dibatalkan. Silakan buat jadwal baru kapan saja Anda siap.",
        nextActionEn:
          "This booking was cancelled. Feel free to reserve a new appointment whenever you are ready.",
      };
  }
}

export function toWibDateKey(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function getWibTodayKey(now: Date = new Date()): string {
  return toWibDateKey(now);
}

export function formatWibTime(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  })
    .format(new Date(iso))
    .replace(".", ":");
}

export function formatWibTimeRange(startIso: string, endIso: string): string {
  return `${formatWibTime(startIso)} - ${formatWibTime(endIso)} WIB`;
}

export function formatWibFullDate(
  dateKey: string,
  locale: "id" | "en",
): string {
  const date = new Date(`${dateKey}T12:00:00+07:00`);
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export type CalendarSessionEntry = {
  id: string;
  trackingCode: string;
  customerName: string;
  status: string;
  slotStart: string;
  slotEnd: string;
  serviceLocation: "STUDIO" | "HOME_SERVICE";
  totalAmountIdr: number;
  paymentScheme: PaymentScheme;
  peopleCount: number;
  packageSummary: string;
};

export type CalendarWorkingDay = {
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
};

export type CalendarBlockedRange = {
  id: string;
  startAt: string;
  endAt: string;
  reason: string;
};

export type CalendarDayCell = {
  dateKey: string;
  dayNumber: number;
  dayOfWeek: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  sessions: CalendarSessionEntry[];
  bookedPeople: number;
  quotaLimit: number;
  isFull: boolean;
  confirmedCount: number;
  waitingCount: number;
  isStudioClosed: boolean;
  blockedReasons: string[];
};

const INACTIVE_STATUSES = new Set(["CANCELLED", "EXPIRED"]);

function formatYmd(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function buildMonthCalendarDays(
  year: number,
  monthIndex: number,
  sessions: CalendarSessionEntry[],
  schedules: CalendarWorkingDay[],
  blockedWindows: CalendarBlockedRange[],
  todayKey: string = getWibTodayKey(),
): CalendarDayCell[] {
  const scheduleByDay = new Map<number, CalendarWorkingDay>(
    schedules.map((s) => [s.dayOfWeek, s]),
  );

  const sessionsByDate = new Map<string, CalendarSessionEntry[]>();
  for (const session of sessions) {
    const key = toWibDateKey(session.slotStart);
    const list = sessionsByDate.get(key) ?? [];
    list.push(session);
    sessionsByDate.set(key, list);
  }
  for (const list of sessionsByDate.values()) {
    list.sort((a, b) => Date.parse(a.slotStart) - Date.parse(b.slotStart));
  }

  const parsedBlocks = blockedWindows.map((b) => ({
    startMs: Date.parse(b.startAt),
    endMs: Date.parse(b.endAt),
    reason: b.reason,
  }));

  const firstDayUtc = new Date(Date.UTC(year, monthIndex, 1));
  const leadingOffset = firstDayUtc.getUTCDay(); // 0 = Sunday
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const totalCells = leadingOffset + daysInMonth <= 35 ? 35 : 42;

  const cells: CalendarDayCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    const cellUtc = new Date(Date.UTC(year, monthIndex, 1 - leadingOffset + i));
    const cellYear = cellUtc.getUTCFullYear();
    const cellMonth = cellUtc.getUTCMonth();
    const cellDay = cellUtc.getUTCDate();
    const dayOfWeek = cellUtc.getUTCDay();
    const dateKey = formatYmd(cellYear, cellMonth, cellDay);

    const daySessions = sessionsByDate.get(dateKey) ?? [];
    const activeSessions = daySessions.filter(
      (s) => !INACTIVE_STATUSES.has(s.status),
    );
    const bookedPeople = activeSessions.reduce(
      (sum, s) => sum + Math.max(1, s.peopleCount),
      0,
    );
    const confirmedCount = activeSessions.filter(
      (s) => s.status === "VERIFIED_PAID" || s.status === "COMPLETED",
    ).length;
    const waitingCount = activeSessions.filter(
      (s) =>
        s.status === "WAITING_VERIFICATION" ||
        s.status === "PENDING_PAYMENT" ||
        s.status === "PAYMENT_REJECTED",
    ).length;

    const sched = scheduleByDay.get(dayOfWeek);
    const isStudioClosed = sched ? !sched.isOpen : false;

    const dayStartMs = Date.parse(`${dateKey}T00:00:00+07:00`);
    const dayEndMs = Date.parse(`${dateKey}T23:59:59+07:00`);
    const blockedReasons = parsedBlocks
      .filter((b) => b.startMs <= dayEndMs && b.endMs >= dayStartMs)
      .map((b) => b.reason);

    cells.push({
      dateKey,
      dayNumber: cellDay,
      dayOfWeek,
      isCurrentMonth: cellMonth === monthIndex && cellYear === year,
      isToday: dateKey === todayKey,
      sessions: daySessions,
      bookedPeople,
      quotaLimit: MAX_DAILY_PEOPLE,
      isFull: bookedPeople >= MAX_DAILY_PEOPLE,
      confirmedCount,
      waitingCount,
      isStudioClosed,
      blockedReasons,
    });
  }

  return cells;
}
