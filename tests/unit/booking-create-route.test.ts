import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/bookings/route";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), orderInsert: vi.fn(), itemInsert: vi.fn(), holdInsert: vi.fn(), historyInsert: vi.fn() }));

vi.mock("@/lib/auth/session", () => ({ getAuthContext: mocks.auth }));
vi.mock("@/lib/booking/slot-engine", () => ({
  HOME_SERVICE_TRAVEL_BUFFER: 30,
  computeEffectiveBlockMinutes: (duration: number, location: string) => duration + (location === "HOME_SERVICE" ? 30 : 0),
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
    return { insert };
  },
}) }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue(null);
  for (const insert of [mocks.orderInsert, mocks.itemInsert, mocks.holdInsert, mocks.historyInsert]) {
    insert.mockResolvedValue({ error: null });
  }
});

function bookingRequest() {
  const payload = {
    customerName: "Local Guest", customerEmail: "guest@example.test", customerPhone: "081234567890",
    serviceLocation: "STUDIO", eventDate: "2026-12-20", startTime: "07:00",
    items: [{ packageId: "pkg-graduation", quantity: 1 }],
    userId: "client-supplied-user-id",
  };
  return { headers: new Headers({ "content-type": "application/json" }), json: async () => payload } as Request;
}

it("creates a guest ticket without trusting a client supplied user id", async () => {
  const response = await POST(bookingRequest());
  expect(response.status).toBe(201);
  const body = await response.json();
  expect(body.checkout).toEqual({ mode: "GUEST", href: `/guest/payment/${body.ticket.code}?token=${body.accessToken}` });
  expect(mocks.orderInsert).toHaveBeenCalledWith(expect.objectContaining({ userId: null, status: "PENDING_PAYMENT" }));
  expect(mocks.holdInsert).toHaveBeenCalledWith(expect.objectContaining({ lockState: "HELD" }));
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
