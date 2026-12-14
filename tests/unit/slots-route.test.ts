import { beforeEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/slots/route";
const { load } = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("@/lib/booking/slot-engine", () => ({ getAvailableSlotsForDate: load }));
beforeEach(() => vi.clearAllMocks());
it("returns a retryable uncached error rather than available hours when storage fails", async () => {
  load.mockRejectedValue(new Error("private database detail"));
  const response = await GET(new Request("http://localhost/api/slots?date=2027-05-15&duration=120"));
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(JSON.stringify(await response.json())).not.toContain("private");
});
