import { describe, expect, it } from "vitest";
import { computeSlotOptions, BOOKING_SLOT_MINUTES } from "@/lib/booking/slot-engine";

const base = {
  date: "2027-05-15", totalMinutes: 60,
  schedule: { isOpen: true, openTime: "03:00", closeTime: "06:00" },
  blockedWindows: [], slotHolds: [], now: new Date("2027-05-14T10:00:00+07:00"),
};

describe("visible booking slot options", () => {
  it("keeps late starts visible rather than shrinking the grid with duration", () => {
    const options = computeSlotOptions(base);
    expect(options).toHaveLength(6);
    expect(options.at(-1)).toEqual({ time: "05:30", available: false, reason: "INSUFFICIENT_TIME" });
    expect(options[0]).toEqual({ time: "03:00", available: true, reason: null });
    expect(computeSlotOptions({ ...base, totalMinutes: 240 })).toHaveLength(6);
    expect(computeSlotOptions({ ...base, totalMinutes: 240 }).every(s => !s.available)).toBe(true);
  });

  it("distinguishes booking and admin blocks and allows touching boundaries", () => {
    const options = computeSlotOptions({ ...base, totalMinutes: 30,
      blockedWindows: [{ startAt: "2027-05-15T03:00:00+07:00", endAt: "2027-05-15T03:30:00+07:00" }],
      slotHolds: [{ startAt: "2027-05-15T04:00:00+07:00", endAt: "2027-05-15T05:00:00+07:00", lockState: "CONFIRMED", expiresAt: base.now }],
    });
    expect(options.map(s => [s.time, s.reason])).toEqual([
      ["03:00", "BLOCKED"], ["03:30", null], ["04:00", "BOOKED"],
      ["04:30", "BOOKED"], ["05:00", null], ["05:30", null],
    ]);
  });

  it("releases expired holds but respects live holds and service buffers", () => {
    const held = { startAt: "2027-05-15T05:00:00+07:00", endAt: "2027-05-15T06:00:00+07:00", lockState: "HELD" as const, expiresAt: "2027-05-14T11:00:00+07:00" };
    expect(computeSlotOptions({ ...base, totalMinutes: 120, slotHolds: [held] }).find(s => s.time === "03:30")?.reason).toBe("BOOKED");
    expect(computeSlotOptions({ ...base, slotHolds: [{ ...held, expiresAt: base.now }] }).find(s => s.time === "05:00")?.available).toBe(true);
  });

  it("blocks every overlapping start in a 03:00–05:00 session and frees 05:00", () => {
    const options = computeSlotOptions({ ...base, totalMinutes: 120,
      schedule: { isOpen: true, openTime: "03:00", closeTime: "07:00" },
      slotHolds: [{ startAt: "2027-05-15T03:00:00+07:00", endAt: "2027-05-15T05:00:00+07:00", lockState: "CONFIRMED", expiresAt: base.now }],
    });
    expect(options.filter(s => s.reason === "BOOKED").map(s => s.time)).toEqual(["03:00", "03:30", "04:00", "04:30"]);
    expect(options.find(s => s.time === "05:00")?.available).toBe(true);
    expect(options.find(s => s.time === "05:30")?.reason).toBe("INSUFFICIENT_TIME");
  });

  it("blocks 03:30 in a 03:00–04:00 session and frees 04:00", () => {
    const options = computeSlotOptions({ ...base, totalMinutes: 60,
      slotHolds: [{ startAt: "2027-05-15T03:00:00+07:00", endAt: "2027-05-15T04:00:00+07:00", lockState: "CONFIRMED", expiresAt: base.now }],
    });
    expect(options.filter(s => s.reason === "BOOKED").map(s => s.time)).toEqual(["03:00", "03:30"]);
    expect(options.find(s => s.time === "04:00")?.available).toBe(true);
  });

  it("keeps a submitted payment proof booked after the initial payment deadline", () => {
    const options = computeSlotOptions({ ...base, totalMinutes: BOOKING_SLOT_MINUTES,
      schedule: { isOpen: true, openTime: "03:00", closeTime: "07:00" },
      slotHolds: [{ startAt: "2027-05-15T03:00:00+07:00", endAt: "2027-05-15T05:00:00+07:00", lockState: "HELD", expiresAt: "2027-05-14T09:00:00+07:00", orderStatus: "WAITING_VERIFICATION" }],
    });
    expect(options.find(s => s.time === "03:30")?.reason).toBe("BOOKED");
  });

  it("keeps every slot disabled for closed days, quota and out of range", () => {
    for (const [overrides, reason] of [
      [{ schedule: { ...base.schedule, isOpen: false } }, "CLOSED"],
      [{ remainingQuota: 1, requestedPeople: 2 }, "DAILY_QUOTA"],
      [{ withinBookingWindow: false }, "OUT_OF_RANGE"],
    ] as const) {
      const options = computeSlotOptions({ ...base, ...overrides });
      expect(options).toHaveLength(6);
      expect(options.every(s => !s.available && s.reason === reason)).toBe(true);
    }
  });

  it("marks past starts unavailable", () => {
    expect(computeSlotOptions({ ...base, now: new Date("2027-05-15T03:30:00+07:00") }).slice(0, 3).map(s => s.reason)).toEqual(["PAST", "PAST", null]);
  });
});
