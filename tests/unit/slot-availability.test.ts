import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getAvailableSlotsForDate } from "@/lib/booking/slot-engine";

const state = vi.hoisted(() => ({
  failure: "", closed: false, quantity: 0,
}));
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: () => ({
  from: (table: string) => {
    const data = table === "WorkingSchedule" ? { isOpen: !state.closed, openTime: "03:00", closeTime: "05:00" }
      : table === "SlotHold" && state.quantity ? [{ orderId: "private", startAt: "2027-05-15T03:00:00+07:00", endAt: "2027-05-15T04:00:00+07:00", lockState: "CONFIRMED", expiresAt: "2027-05-14T03:00:00+07:00" }]
        : table === "OrderItem" ? [{ packageId: "main", quantity: state.quantity }] : [];
    const result = { data: state.failure === table ? null : data, error: state.failure === table ? { message: "Database unavailable" } : null };
    const chain = { select: () => chain, eq: () => chain, in: () => chain, lt: () => chain, gt: () => chain, maybeSingle: async () => result, then: (resolve: (value: typeof result) => unknown) => Promise.resolve(result).then(resolve) };
    return chain;
  },
}) }));
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date("2027-05-14T10:00:00+07:00")); state.failure = ""; state.closed = false; state.quantity = 0; });
afterEach(() => vi.useRealTimers());

it("preserves closed and quota-blocked hours in the public response without private details", async () => {
  state.closed = true;
  const closed = await getAvailableSlotsForDate("2027-05-15", 60);
  expect(closed.slots).toEqual([]);
  expect(closed.slotOptions).toHaveLength(4);
  expect(closed.slotOptions.every(s => s.reason === "CLOSED")).toBe(true);
  state.closed = false; state.quantity = 4;
  const quota = await getAvailableSlotsForDate("2027-05-15", 60, 2);
  expect(quota.remainingQuota).toBe(1);
  expect(quota.slotOptions.every(s => s.reason === "DAILY_QUOTA")).toBe(true);
  expect(JSON.stringify(quota)).not.toContain("private");
});

it.each(["WorkingSchedule", "BlockedWindow", "SlotHold", "OrderItem", "ServicePackage"])("does not offer free hours when %s fails", async table => {
  state.failure = table; state.quantity = 1;
  await expect(getAvailableSlotsForDate("2027-05-15", 60)).rejects.toThrow();
});
