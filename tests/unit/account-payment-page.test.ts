import { beforeEach, expect, it, vi } from "vitest";
import AccountPaymentPage from "@/app/dashboard/payment/[code]/page";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), find: vi.fn(), claim: vi.fn(), build: vi.fn(), methods: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ requireUser: mocks.auth }));
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: () => ({}) }));
vi.mock("@/lib/booking/ticket-reader", () => ({ findTicketOrder: mocks.find, buildBookingTicket: mocks.build }));
vi.mock("@/lib/booking/claim-guest-ticket", () => ({ claimGuestTicketIfVerified: mocks.claim }));
vi.mock("@/lib/booking/payment-methods", () => ({ getActivePaymentMethods: mocks.methods }));
vi.mock("@/components/booking/AccountPaymentClient", () => ({ AccountPaymentClient: () => null }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND"); } }));

const order = { id: "order-1", trackingCode: "NCHA-LOCAL01", userId: "owner-1", status: "PENDING_PAYMENT" };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "owner-1" }, profile: { name: "Owner" } });
  mocks.find.mockResolvedValue(order);
  mocks.build.mockResolvedValue({ code: order.trackingCode, status: order.status });
  mocks.methods.mockResolvedValue([{ code: "QRIS_STUDIO" }]);
});

it("loads the account payment page from the session owner", async () => {
  const element = await AccountPaymentPage({ params: Promise.resolve({ code: "ncha-local01" }) });
  expect(mocks.auth).toHaveBeenCalledWith("/dashboard/payment/NCHA-LOCAL01");
  expect(element.props.ticket.code).toBe("NCHA-LOCAL01");
  expect(element.props.profile.name).toBe("Owner");
});

it("does not show another account's payment page", async () => {
  mocks.auth.mockResolvedValue({ user: { id: "foreign-user" }, profile: {} });
  await expect(AccountPaymentPage({ params: Promise.resolve({ code: "NCHA-LOCAL01" }) })).rejects.toThrow("NOT_FOUND");
  expect(mocks.build).not.toHaveBeenCalled();
});

it("claims a matching verified guest ticket before showing account payment", async () => {
  mocks.find.mockResolvedValueOnce({ ...order, userId: null }).mockResolvedValueOnce(order);
  mocks.claim.mockResolvedValue(true);
  const element = await AccountPaymentPage({ params: Promise.resolve({ code: "NCHA-LOCAL01" }) });
  expect(mocks.claim).toHaveBeenCalledOnce();
  expect(element.props.ticket.code).toBe("NCHA-LOCAL01");
});
