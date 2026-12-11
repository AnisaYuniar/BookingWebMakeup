import crypto from "node:crypto";
import { beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/bookings/track/route";

const mocks = vi.hoisted(() => ({ find: vi.fn(), build: vi.fn(), auth: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getAuthContext: mocks.auth }));
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: () => ({}) }));
vi.mock("@/lib/booking/ticket-reader", () => ({ findTicketOrder: mocks.find, buildBookingTicket: mocks.build,
  formatWibDate: () => "2026-12-20", formatWibTime: () => "07:00" }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue(null);
  mocks.find.mockResolvedValue({ id: "order-1", trackingCode: "NCHA-LOCAL01", userId: null,
    accessTokenHash: crypto.createHash("sha256").update("guest-secret").digest("hex"),
    customerName: "Private Guest", customerEmail: "private@example.test", customerPhone: "08123",
    status: "PENDING_PAYMENT", slotStart: "2026-12-20T00:00:00Z", expiresAt: "2026-12-20T02:00:00Z" });
  mocks.build.mockResolvedValue({ code: "NCHA-LOCAL01", customerName: "Private Guest", status: "PENDING_PAYMENT" });
});

it("shows only a public status when a code is known", async () => {
  const response = await GET(new Request("http://localhost/api/bookings/track?code=NCHA-LOCAL01"));
  const body = await response.json();
  expect(response.status).toBe(200);
  expect(body.summary).toMatchObject({ code: "NCHA-LOCAL01", status: "PENDING_PAYMENT" });
  expect(JSON.stringify(body)).not.toContain("Private Guest");
  expect(JSON.stringify(body)).not.toContain("private@example.test");
  expect(body.summary).not.toHaveProperty("eventDate");
});

it("returns private details only for a valid guest token", async () => {
  const request = new Request("http://localhost/api/bookings/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: "NCHA-LOCAL01", token: "guest-secret" }) });
  const response = await POST(request);
  expect(response.status).toBe(200);
  expect((await response.json()).ticket.customerName).toBe("Private Guest");
});

it("does not use another account session to reveal a guest ticket", async () => {
  mocks.auth.mockResolvedValue({ user: { id: "another-user" }, role: "CLIENT" });
  const request = new Request("http://localhost/api/bookings/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: "NCHA-LOCAL01" }) });
  const response = await POST(request);
  expect(response.status).toBe(403);
  expect(mocks.build).not.toHaveBeenCalled();
});

it("stops accepting the guest token after the ticket belongs to an account", async () => {
  mocks.find.mockResolvedValueOnce({ id: "order-1", trackingCode: "NCHA-LOCAL01", userId: "account-owner",
    accessTokenHash: crypto.createHash("sha256").update("guest-secret").digest("hex") });
  const response = await POST(new Request("http://localhost/api/bookings/track", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: "NCHA-LOCAL01", token: "guest-secret" }),
  }));
  expect(response.status).toBe(403);
});
