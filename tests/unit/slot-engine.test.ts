import { describe, expect, it } from "vitest";
import { computeAvailableSlots } from "@/lib/booking/slot-engine";

describe("dynamic slot engine", () => {
  const date = "2027-05-15";
  const now = new Date("2027-05-14T10:00:00+07:00");

  it("returns empty array when studio is closed", () => {
    const slots = computeAvailableSlots({
      date,
      totalMinutes: 90,
      schedule: { isOpen: false, openTime: "05:00", closeTime: "20:00" },
      blockedWindows: [],
      slotHolds: [],
      now,
    });
    expect(slots).toEqual([]);
  });

  it("excludes blocked windows and active HELD/CONFIRMED holds, but allows expired HELD", () => {
    const slots = computeAvailableSlots({
      date,
      totalMinutes: 90,
      schedule: { isOpen: true, openTime: "05:00", closeTime: "10:00" },
      blockedWindows: [
        {
          startAt: "2027-05-15T05:00:00+07:00",
          endAt: "2027-05-15T06:00:00+07:00",
        },
      ],
      slotHolds: [
        // Active CONFIRMED from 07:00 to 08:30
        {
          startAt: "2027-05-15T07:00:00+07:00",
          endAt: "2027-05-15T08:30:00+07:00",
          lockState: "CONFIRMED",
          expiresAt: "2027-05-15T07:00:00+07:00",
        },
        // Expired HELD at 08:30 -> should NOT block
        {
          startAt: "2027-05-15T08:30:00+07:00",
          endAt: "2027-05-15T10:00:00+07:00",
          lockState: "HELD",
          expiresAt: "2027-05-14T09:00:00+07:00",
        },
      ],
      now,
    });

    expect(slots).toEqual(["08:30"]);
  });

  it("excludes slots that already passed", () => {
    const sameDayNow = new Date("2027-05-15T07:15:00+07:00");
    const slots = computeAvailableSlots({
      date,
      totalMinutes: 60,
      schedule: { isOpen: true, openTime: "05:00", closeTime: "09:00" },
      blockedWindows: [],
      slotHolds: [],
      now: sameDayNow,
    });

    expect(slots).toEqual(["07:30", "08:00"]);
  });
});
