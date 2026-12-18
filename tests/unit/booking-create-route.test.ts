import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/bookings/route";
import { BOOKING_SLOT_MINUTES } from "@/lib/booking/constants";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), orderInsert: vi.fn(), itemInsert: vi.fn(), holdInsert: vi.fn(), historyInsert: vi.fn() }));

vi.mock("@/lib/auth/session", () => ({ getAuthContext: mocks.auth }));
vi.mock("@/lib/booking/slot-engine", async () => ({
  BOOKING_SLOT_MINUTES: (await import("@/lib/booking/constants")).BOOKING_SLOT_MINUTES,
  HOME_SERVICE_TRAVEL_BUFFER: 30,
  expireStaleHolds: async () => {},
  getAvailableSlotsForDate: async () => ({ isOpen: true, reason: "OK", slots: ["07:00"], remainingQuota: 4 }),
  isDateWithinBookingWindow: () => true,
}));
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: () => ({
  from: (table: string) => {
    if (table === "ServicePackage") return { select: () => ({ eq: async () => ({ data: [] }) }) };
    const insert = table === "Order" ? mocks.orderInsert
      : table === "OrderItem" ? mocks.itemInsert
        : table === "SlotHold" ? mocks.holdInsert : mocks.historyInsert;
    return { insert, delete: () => ({ eq: async () => ({ error: null }) }) };
  },
}) }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue(null);
  for (const insert of [mocks.orderInsert, mocks.itemInsert, mocks.holdInsert, mocks.historyInsert]) {
    insert.mockResolvedValue({ error: null });
  }
});

function bookingRequest(overrides: Record<string, unknown> = {}) {
  const payload = {
    customerName: "Local Guest", customerEmail: "guest@example.test", customerPhone: "081234567890",
    serviceLocation: "STUDIO", eventDate: "2026-12-20", startTime: "07:00",
    items: [{ packageId: "pkg-graduation", quantity: 1 }],
    userId: "client-supplied-user-id",
    ...overrides,
  };
  return { headers: new Headers({ "content-type": "application/json" }), json: async () => payload } as Request;
}

const slotStart = "2026-12-20T00:00:00.000Z";
const slotEnd = new Date(Date.parse(slotStart) + BOOKING_SLOT_MINUTES * 60_000).toISOString();

it("creates a guest ticket without trusting a client supplied user id", async () => {
  const checkoutStartedAt = Date.now();
  const response = await POST(bookingRequest());
  const checkoutFinishedAt = Date.now();
  expect(response.status).toBe(201);
  const body = await response.json();
  expect(body.checkout).toEqual({ mode: "GUEST", href: `/guest/payment/${body.ticket.code}?token=${body.accessToken}` });
  expect(mocks.orderInsert).toHaveBeenCalledWith(expect.objectContaining({ userId: null, status: "PENDING_PAYMENT" }));
  expect(mocks.holdInsert).toHaveBeenCalledWith(expect.objectContaining({ lockState: "HELD" }));
  expect(mocks.holdInsert).toHaveBeenCalledWith(expect.objectContaining({
    startAt: slotStart, endAt: slotEnd,
  }));
  const orderExpiresAt = Date.parse(mocks.orderInsert.mock.calls[0][0].expiresAt);
  const holdExpiresAt = Date.parse(mocks.holdInsert.mock.calls[0][0].expiresAt);
  expect(orderExpiresAt).toBeGreaterThanOrEqual(checkoutStartedAt + 2 * 60 * 60_000);
  expect(orderExpiresAt).toBeLessThanOrEqual(checkoutFinishedAt + 2 * 60 * 60_000);
  expect(holdExpiresAt).toBe(orderExpiresAt);
});

it("keeps a multi-package Home Service booking in the configured slot", async () => {
  const response = await POST(bookingRequest({ serviceLocation: "HOME_SERVICE", serviceAddress: "Jl. Melati 1", items: [
    { packageId: "pkg-graduation", quantity: 2 }, { packageId: "pkg-addon-hairdo", quantity: 1 },
  ] }));
  expect(response.status).toBe(201);
  expect(mocks.orderInsert).toHaveBeenCalledWith(expect.objectContaining({
    slotStart, slotEnd,
  }));
});

it("returns a conflict when the database rejects an overlapping hold", async () => {
  mocks.holdInsert.mockResolvedValueOnce({ error: { code: "23P01" } });
  const response = await POST(bookingRequest());
  expect(response.status).toBe(409);
  expect((await response.json()).error).toContain("sudah terisi");
});

it("allows one of two concurrent checkouts when the hold constraint rejects the overlap", async () => {
  let claimed = false;
  mocks.holdInsert.mockImplementation(async () => {
    if (claimed) return { error: { code: "23P01" } };
    claimed = true;
    return { error: null };
  });
  const responses = await Promise.all([POST(bookingRequest()), POST(bookingRequest())]);
  expect(responses.map(response => response.status).sort()).toEqual([201, 409]);
});

it("links a logged in booking to the server session", async () => {
  mocks.auth.mockResolvedValue({ user: { id: "server-session-user" }, role: "CLIENT" });
  const response = await POST(bookingRequest());
  expect(response.status).toBe(201);
  const body = await response.json();
  expect(body.checkout).toEqual({ mode: "ACCOUNT", href: `/dashboard/payment/${body.ticket.code}` });
  expect(body).not.toHaveProperty("accessToken");
  expect(mocks.orderInsert).toHaveBeenCalledWith(expect.objectContaining({ userId: "server-session-user" }));
});

it("keeps admin initiated bookings on the guest checkout route", async () => {
  mocks.auth.mockResolvedValue({ user: { id: "admin-user" }, role: "ADMIN" });
  const response = await POST(bookingRequest());
  const body = await response.json();
  expect(body.checkout.mode).toBe("GUEST");
  expect(mocks.orderInsert).toHaveBeenCalledWith(expect.objectContaining({ userId: null }));
});
