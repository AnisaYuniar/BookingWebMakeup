import { beforeEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/slots/route";
import { BOOKING_SLOT_MINUTES } from "@/lib/booking/constants";
const { load } = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("@/lib/booking/slot-engine", async () => ({
  BOOKING_SLOT_MINUTES: (await import("@/lib/booking/constants")).BOOKING_SLOT_MINUTES,
  getAvailableSlotsForDate: load,
}));
beforeEach(() => vi.clearAllMocks());
it("accepts a legacy duration query but always uses the configured session", async () => {
  load.mockResolvedValue({ isOpen: true, reason: "OK", slots: ["03:00"], remainingQuota: 5, slotOptions: [] });
  const response = await GET(new Request("http://localhost/api/slots?date=2027-05-15&duration=30"));
  expect(load).toHaveBeenCalledWith("2027-05-15", BOOKING_SLOT_MINUTES, 1);
  expect((await response.json()).duration).toBe(BOOKING_SLOT_MINUTES);
});
it("uses the configured session when the legacy duration query is omitted", async () => {
  load.mockResolvedValue({ isOpen: true, reason: "OK", slots: ["03:00"], remainingQuota: 5, slotOptions: [] });
  const response = await GET(new Request("http://localhost/api/slots?date=2027-05-15"));
  expect(response.status).toBe(200);
  expect(load).toHaveBeenCalledWith("2027-05-15", BOOKING_SLOT_MINUTES, 1);
  expect((await response.json()).duration).toBe(BOOKING_SLOT_MINUTES);
});
it("returns a retryable uncached error rather than available hours when storage fails", async () => {
  load.mockRejectedValue(new Error("private database detail"));
  const response = await GET(new Request("http://localhost/api/slots?date=2027-05-15"));
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(JSON.stringify(await response.json())).not.toContain("private");
});
