import { beforeEach, expect, it, vi } from "vitest";
import { verifyPaymentAction } from "@/app/actions/admin";

const mocks = vi.hoisted(() => ({ order: vi.fn(), changes: [] as { table: string; values: Record<string, unknown> }[] }));

vi.mock("@/lib/auth/session", () => ({ assertAdmin: async () => ({ user: { id: "admin-local" } }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: () => ({
  from: (table: string) => ({
    select: () => ({ eq: () => ({ maybeSingle: mocks.order }) }),
    update: (values: Record<string, unknown>) => {
      mocks.changes.push({ table, values });
      const chain = { error: null, eq: () => chain };
      return chain;
    },
    insert: async () => ({ error: null }),
  }),
}) }));

beforeEach(() => {
  mocks.changes.length = 0;
  mocks.order.mockResolvedValue({ data: { id: "order-local", status: "WAITING_VERIFICATION", trackingCode: "NCHA-LOCAL01" } });
});

it("confirms the held slot after admin approves the proof", async () => {
  const result = await verifyPaymentAction({ orderId: "order-local", proofId: "proof-local", decision: "APPROVE" });
  expect(result.ok).toBe(true);
  expect(mocks.changes).toContainEqual(expect.objectContaining({ table: "PaymentProof", values: expect.objectContaining({ reviewStatus: "APPROVED" }) }));
  expect(mocks.changes).toContainEqual(expect.objectContaining({ table: "Order", values: expect.objectContaining({ status: "VERIFIED_PAID" }) }));
  expect(mocks.changes).toContainEqual({ table: "SlotHold", values: { lockState: "CONFIRMED" } });
});

it("extends the held slot before reopening a rejected proof", async () => {
  const result = await verifyPaymentAction({ orderId: "order-local", proofId: "proof-local", decision: "REJECT", adminNote: "Nominal tidak sesuai" });
  expect(result.ok).toBe(true);
  const holdDeadline = mocks.changes.findIndex(change => change.table === "SlotHold" && "expiresAt" in change.values);
  const rejection = mocks.changes.findIndex(change => change.table === "Order" && change.values.status === "PAYMENT_REJECTED");
  expect(holdDeadline).toBeGreaterThanOrEqual(0);
  expect(rejection).toBeGreaterThan(holdDeadline);
  expect(mocks.changes).toContainEqual(expect.objectContaining({ table: "PaymentProof", values: expect.objectContaining({ reviewStatus: "REJECTED" }) }));
});
