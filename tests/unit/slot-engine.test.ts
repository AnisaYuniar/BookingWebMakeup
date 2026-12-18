import { describe, expect, it } from "vitest";
import {
  computeAvailableSlots,
  BOOKING_SLOT_MINUTES,
  getBookingDateBounds,
  isDateWithinBookingWindow,
} from "@/lib/booking/slot-engine";
import {
  calculatePayableNow,
  encodeSkinNotesWithPayment,
  parsePaymentMeta,
} from "@/lib/booking/payment-scheme";
import { validateCartRules } from "@/lib/cart/cart-logic";
import { servicePackages } from "@/data/packages";
import { lookbookItems } from "@/data/lookbook";

describe("dynamic slot engine & booking rules", () => {
  const date = "2027-05-15";
  const now = new Date("2027-05-14T10:00:00+07:00");

  it("enforces H+1 to +1 calendar month booking window", () => {
    const dec8 = new Date("2026-12-08T10:00:00+07:00");
    const bounds = getBookingDateBounds(dec8);
    expect(bounds.today).toBe("2026-12-08");
    expect(bounds.minDate).toBe("2026-12-09");
    expect(bounds.maxDate).toBe("2027-01-08");

    expect(isDateWithinBookingWindow("2026-12-08", dec8)).toBe(false);
    expect(isDateWithinBookingWindow("2026-12-09", dec8)).toBe(true);
    expect(isDateWithinBookingWindow("2027-01-08", dec8)).toBe(true);
    expect(isDateWithinBookingWindow("2027-01-09", dec8)).toBe(false);
  });

  it("keeps static package and lookbook durations aligned with the configured session", () => {
    expect(servicePackages.every(pkg => pkg.durationMinutes === BOOKING_SLOT_MINUTES)).toBe(true);
    expect(lookbookItems.every(item => item.durationMinutes === BOOKING_SLOT_MINUTES)).toBe(true);
  });

  it("returns empty array when studio is closed", () => {
    const slots = computeAvailableSlots({
      date,
      totalMinutes: 90,
      schedule: { isOpen: false, openTime: "03:00", closeTime: "20:00" },
      blockedWindows: [],
      slotHolds: [],
      now,
    });
    expect(slots).toEqual([]);
  });

  it("starts at 03:00 and excludes blocked windows and active holds while allowing expired HELD", () => {
    const slots = computeAvailableSlots({
      date,
      totalMinutes: 90,
      schedule: { isOpen: true, openTime: "03:00", closeTime: "08:00" },
      blockedWindows: [
        {
          startAt: "2027-05-15T03:00:00+07:00",
          endAt: "2027-05-15T04:00:00+07:00",
        },
      ],
      slotHolds: [
        {
          startAt: "2027-05-15T05:00:00+07:00",
          endAt: "2027-05-15T06:30:00+07:00",
          lockState: "CONFIRMED",
          expiresAt: "2027-05-15T05:00:00+07:00",
        },
        {
          startAt: "2027-05-15T06:30:00+07:00",
          endAt: "2027-05-15T08:00:00+07:00",
          lockState: "HELD",
          expiresAt: "2027-05-14T09:00:00+07:00",
        },
      ],
      now,
    });

    expect(slots).toEqual(["06:30"]);
  });

  it("enforces max qty 2 for regular packages and allows >2 only for wedding-guest & gradu-family", () => {
    expect(
      validateCartRules([{ packageId: "pkg-graduation", quantity: 2 }], servicePackages).ok,
    ).toBe(true);
    expect(
      validateCartRules([{ packageId: "pkg-graduation", quantity: 3 }], servicePackages).ok,
    ).toBe(false);
    expect(
      validateCartRules([{ packageId: "pkg-wedding-guest", quantity: 4 }], servicePackages).ok,
    ).toBe(true);
    expect(
      validateCartRules([{ packageId: "pkg-gradu-family", quantity: 5 }], servicePackages).ok,
    ).toBe(true);
    expect(
      validateCartRules([{ packageId: "pkg-gradu-family", quantity: 6 }], servicePackages).ok,
    ).toBe(false);
  });

  it("encodes and parses DP 50% vs FULL payment scheme without DB schema changes", () => {
    expect(calculatePayableNow(275000, "DP_50")).toBe(137500);
    expect(calculatePayableNow(275000, "FULL")).toBe(275000);

    const encoded = encodeSkinNotesWithPayment("DP_50", 275000, "Kulit sensitif");
    const parsed = parsePaymentMeta(encoded, 275000);
    expect(parsed).toEqual({
      paymentScheme: "DP_50",
      payableNowIdr: 137500,
      remainingIdr: 137500,
      cleanSkinNotes: "Kulit sensitif",
    });

    const legacy = parsePaymentMeta("Kulit kering", 300000);
    expect(legacy).toEqual({
      paymentScheme: "FULL",
      payableNowIdr: 300000,
      remainingIdr: 0,
      cleanSkinNotes: "Kulit kering",
    });
  });
});
