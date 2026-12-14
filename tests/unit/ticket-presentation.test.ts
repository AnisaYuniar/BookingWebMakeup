import { expect, it } from "vitest";
import { canContinuePayment, ticketStatus, ticketTime } from "@/components/tracking/ticket-presentation";
import { DEMO_TICKET } from "@/lib/booking/tickets";
import { trackingId } from "@/lib/i18n/tracking";

it("allows payment only with access, a payable status, and an unexpired hold", () => {
  const now = Date.parse("2026-12-14T00:00:00Z");
  const ticket = { ...DEMO_TICKET, status: "PENDING_PAYMENT" as const, expiresAt: "2026-12-14T01:00:00Z" };
  expect(canContinuePayment(ticket, "secret", now)).toBe(true);
  expect(canContinuePayment(ticket, null, now)).toBe(false);
  expect(canContinuePayment(ticket, "secret", now + 3_600_000)).toBe(false);
  expect(canContinuePayment({ ...ticket, status: "VERIFIED_PAID" }, "secret", now)).toBe(false);
});
it("formats actual history instants in WIB", () => {
  expect(ticketTime("2026-12-01T00:00:00Z", "en")).toContain("07:00 WIB");
  expect(ticketTime("invalid", "id")).toBe("—");
});
it("handles future status names without inventing a timeline or exposing a raw enum", () => {
  expect(ticketStatus("FUTURE_STATUS", trackingId)).toEqual(trackingId.unknownStatus);
});
