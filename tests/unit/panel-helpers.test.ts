import { describe, expect, it } from "vitest";
import {
  buildMonthCalendarDays,
  formatWibTimeRange,
  getTicketProgressState,
  toWibDateKey,
  type CalendarBlockedRange,
  type CalendarSessionEntry,
  type CalendarWorkingDay,
} from "@/lib/panel/panel-helpers";

describe("panel-helpers: ticket progress & admin calendar", () => {
  it("maps every order status to the expected 4-step ticket progress state", () => {
    const pending = getTicketProgressState("PENDING_PAYMENT");
    expect(pending.percent).toBe(33);
    expect(pending.needsUpload).toBe(true);
    expect(pending.steps.map((s) => s.state)).toEqual([
      "done",
      "current",
      "upcoming",
      "upcoming",
    ]);

    const rejected = getTicketProgressState("PAYMENT_REJECTED");
    expect(rejected.needsUpload).toBe(true);
    expect(rejected.steps[1].state).toBe("warning");

    const waiting = getTicketProgressState("WAITING_VERIFICATION");
    expect(waiting.percent).toBe(68);
    expect(waiting.needsUpload).toBe(false);
    expect(waiting.steps.map((s) => s.state)).toEqual([
      "done",
      "done",
      "current",
      "upcoming",
    ]);

    const paid = getTicketProgressState("VERIFIED_PAID");
    expect(paid.percent).toBe(100);
    expect(paid.steps.every((s) => s.state === "done")).toBe(true);

    const completed = getTicketProgressState("COMPLETED");
    expect(completed.percent).toBe(100);
    expect(completed.steps[3].labelEn).toBe("Session Done");

    const cancelled = getTicketProgressState("CANCELLED");
    expect(cancelled.isTerminalNegative).toBe(true);
    expect(cancelled.steps[1].state).toBe("cancelled");

    const expired = getTicketProgressState("EXPIRED");
    expect(expired.isTerminalNegative).toBe(true);
    expect(expired.steps[3].labelId).toBe("Kedaluwarsa");
  });

  it("buckets early-morning WIB slots onto the exact Jakarta calendar date", () => {
    // 2026-12-15 04:30 WIB is 2026-12-14 21:30 UTC; must stay 2026-12-15 in WIB!
    const earlyMorningIso = "2026-12-14T21:30:00.000Z";
    expect(toWibDateKey(earlyMorningIso)).toBe("2026-12-15");
    expect(
      formatWibTimeRange("2026-12-14T21:30:00.000Z", "2026-12-14T23:00:00.000Z"),
    ).toBe("04:30 - 06:00 WIB");
  });

  it("builds monthly calendar grid with daily quota, closed weekdays, and blocked windows", () => {
    const sessions: CalendarSessionEntry[] = [
      {
        id: "ord-1",
        trackingCode: "NCHA-1001",
        customerName: "Salsa",
        status: "VERIFIED_PAID",
        slotStart: "2026-12-15T06:00:00+07:00",
        slotEnd: "2026-12-15T08:00:00+07:00",
        serviceLocation: "STUDIO",
        totalAmountIdr: 550000,
        paymentScheme: "DP_50",
        peopleCount: 3,
        packageSummary: "3x Wedding Guest",
      },
      {
        id: "ord-2",
        trackingCode: "NCHA-1002",
        customerName: "Nadia",
        status: "WAITING_VERIFICATION",
        slotStart: "2026-12-15T09:00:00+07:00",
        slotEnd: "2026-12-15T11:00:00+07:00",
        serviceLocation: "HOME_SERVICE",
        totalAmountIdr: 550000,
        paymentScheme: "FULL",
        peopleCount: 2,
        packageSummary: "2x Graduation",
      },
      {
        id: "ord-cancelled",
        trackingCode: "NCHA-1003",
        customerName: "Cancelled Guest",
        status: "CANCELLED",
        slotStart: "2026-12-15T12:00:00+07:00",
        slotEnd: "2026-12-15T13:30:00+07:00",
        serviceLocation: "STUDIO",
        totalAmountIdr: 200000,
        paymentScheme: "FULL",
        peopleCount: 2,
        packageSummary: "2x Gradu Family",
      },
    ];

    const schedules: CalendarWorkingDay[] = [
      { dayOfWeek: 0, isOpen: false, openTime: "05:00", closeTime: "19:00" },
      { dayOfWeek: 2, isOpen: true, openTime: "05:00", closeTime: "19:00" },
    ];

    const blockedWindows: CalendarBlockedRange[] = [
      {
        id: "blk-1",
        startAt: "2026-12-20T00:00:00+07:00",
        endAt: "2026-12-21T23:59:59+07:00",
        reason: "Cuti Keluarga",
      },
    ];

    const days = buildMonthCalendarDays(
      2026,
      11, // December (0-indexed)
      sessions,
      schedules,
      blockedWindows,
      "2026-12-10",
    );

    expect(days.length === 35 || days.length === 42).toBe(true);

    const todayCell = days.find((d) => d.dateKey === "2026-12-10");
    expect(todayCell?.isToday).toBe(true);

    const busyDay = days.find((d) => d.dateKey === "2026-12-15");
    expect(busyDay?.bookedPeople).toBe(5); // 3 + 2 active; cancelled excluded
    expect(busyDay?.isFull).toBe(true);
    expect(busyDay?.confirmedCount).toBe(1);
    expect(busyDay?.waitingCount).toBe(1);
    expect(busyDay?.sessions).toHaveLength(3);

    const sundayCell = days.find((d) => d.dateKey === "2026-12-06");
    expect(sundayCell?.dayOfWeek).toBe(0);
    expect(sundayCell?.isStudioClosed).toBe(true);

    const blockedCell = days.find((d) => d.dateKey === "2026-12-20");
    expect(blockedCell?.blockedReasons).toEqual(["Cuti Keluarga"]);
  });
});
