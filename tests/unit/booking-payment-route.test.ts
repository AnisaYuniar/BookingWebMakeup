import crypto from "node:crypto";
import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/bookings/proof/route";

const mocks = vi.hoisted(() => ({ order: vi.fn(), hold: vi.fn(), method: vi.fn(), upload: vi.fn(), remove: vi.fn(), proofInsert: vi.fn(), historyInsert: vi.fn(), orderUpdate: vi.fn(), updatedOrder: vi.fn(), auth: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getAuthContext: mocks.auth }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: () => ({
  from: (table: string) => table === "Order"
    ? { select: () => ({ eq: () => ({ maybeSingle: mocks.order }) }), update: (payload: unknown) => { mocks.orderUpdate(payload); return { eq: () => ({ in: () => ({ gt: () => ({ select: () => ({ maybeSingle: mocks.updatedOrder }) }) }) }) }; } }
    : table === "SlotHold"
      ? { select: () => ({ eq: () => ({ maybeSingle: mocks.hold }) }) }
    : table === "PaymentMethod"
      ? { select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: mocks.method }) }) }) }
      : { insert: table === "PaymentProof" ? mocks.proofInsert : mocks.historyInsert },
  storage: { from: () => ({ upload: mocks.upload, remove: mocks.remove }) },
}) }));

function proofRequest(method = "BCA_VA", scheme: "DP_50" | "FULL" = "DP_50", file = new File(["image"], "proof.png", { type: "image/png" }), token: string | null = "guest-secret") {
  const form = new FormData();
  form.set("code", "NCHA-LOCAL01");
  form.set("bankSenderName", "Local Guest");
  form.set("email", "guest@example.test");
  if (token) form.set("token", token);
  form.set("paymentMethodCode", method);
  form.set("paymentScheme", scheme);
  form.set("proofFile", file);
  return { formData: async () => form } as Request;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue(null);
  mocks.order.mockResolvedValue({ data: {
    id: "order-1", trackingCode: "NCHA-LOCAL01", userId: null,
    customerEmail: "guest@example.test", accessTokenHash: crypto.createHash("sha256").update("guest-secret").digest("hex"), status: "PENDING_PAYMENT",
    paymentMethodId: null, totalAmountIdr: 275000, skinNotes: null,
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  } });
  mocks.method.mockResolvedValue({ data: null });
  mocks.hold.mockResolvedValue({ data: { lockState: "HELD", expiresAt: new Date(Date.now() + 3600000).toISOString() } });
  mocks.upload.mockResolvedValue({ error: null });
  mocks.proofInsert.mockResolvedValue({ error: null });
  mocks.historyInsert.mockResolvedValue({ error: null });
  mocks.updatedOrder.mockResolvedValue({ data: { id: "order-1" }, error: null });
});

it("rejects proof after the slot hold expires", async () => {
  mocks.order.mockResolvedValue({ data: {
    id: "order-1", trackingCode: "NCHA-LOCAL01", userId: null,
    customerEmail: "guest@example.test", accessTokenHash: crypto.createHash("sha256").update("guest-secret").digest("hex"), status: "PENDING_PAYMENT",
    paymentMethodId: null, totalAmountIdr: 275000, skinNotes: null,
    expiresAt: new Date(Date.now() - 1000).toISOString(),
  } });
  const response = await POST(proofRequest());
  expect(response.status).toBe(409);
  expect((await response.json()).error).toContain("Masa tahan slot berakhir");
  expect(mocks.upload).not.toHaveBeenCalled();
});

it("rejects a payment method that is not active", async () => {
  const response = await POST(proofRequest());
  expect(response.status).toBe(400);
  expect((await response.json()).error).toContain("Metode pembayaran tidak tersedia");
  expect(mocks.upload).not.toHaveBeenCalled();
});

it("rejects code and email without the guest secret", async () => {
  const response = await POST(proofRequest("BCA_VA", "DP_50", new File(["image"], "proof.png", { type: "image/png" }), null));
  expect(response.status).toBe(403);
  expect(mocks.upload).not.toHaveBeenCalled();
});

it("accepts the order owner from the server session without a guest secret", async () => {
  mocks.auth.mockResolvedValue({ user: { id: "account-owner" }, role: "CLIENT" });
  mocks.order.mockResolvedValue({ data: {
    id: "order-1", trackingCode: "NCHA-LOCAL01", userId: "account-owner",
    customerEmail: "guest@example.test", accessTokenHash: "unused", status: "PENDING_PAYMENT",
    paymentMethodId: null, totalAmountIdr: 275000, skinNotes: null,
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  } });
  mocks.method.mockResolvedValue({ data: { id: "method-bca" } });
  const response = await POST(proofRequest("BCA_VA", "FULL", new File(["image"], "proof.png", { type: "image/png" }), null));
  expect(response.status).toBe(200);
});

it("rejects the former guest token after an account claims the ticket", async () => {
  mocks.order.mockResolvedValue({ data: {
    id: "order-1", trackingCode: "NCHA-LOCAL01", userId: "account-owner",
    customerEmail: "guest@example.test", accessTokenHash: crypto.createHash("sha256").update("guest-secret").digest("hex"),
    status: "PENDING_PAYMENT", paymentMethodId: null, totalAmountIdr: 275000, skinNotes: null,
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  } });
  const response = await POST(proofRequest());
  expect(response.status).toBe(403);
  expect(mocks.upload).not.toHaveBeenCalled();
});

it("rejects proof when the slot hold was released", async () => {
  mocks.hold.mockResolvedValue({ data: { lockState: "RELEASED", expiresAt: new Date(Date.now() + 3600000).toISOString() } });
  const response = await POST(proofRequest());
  expect(response.status).toBe(409);
  expect(mocks.upload).not.toHaveBeenCalled();
});

it("stores the selected method, deposit amount, and proof before marking the order for review", async () => {
  mocks.method.mockResolvedValue({ data: { id: "method-bca" } });
  const response = await POST(proofRequest());
  expect(response.status).toBe(200);
  expect(mocks.proofInsert).toHaveBeenCalledWith(expect.objectContaining({
    paymentMethodId: "method-bca", paymentMethodCode: "BCA_VA",
    paymentScheme: "DP_50", amountIdr: 137500,
  }));
  expect(mocks.orderUpdate).toHaveBeenCalledWith(expect.objectContaining({
    paymentMethodId: "method-bca", status: "WAITING_VERIFICATION",
  }));
});

it("stores the full amount when the customer chooses full payment", async () => {
  mocks.method.mockResolvedValue({ data: { id: "method-bca" } });
  const response = await POST(proofRequest("BCA_VA", "FULL"));
  expect(response.status).toBe(200);
  expect(mocks.proofInsert).toHaveBeenCalledWith(expect.objectContaining({ paymentScheme: "FULL", amountIdr: 275000 }));
});

it("rejects unsupported proof formats and oversized images", async () => {
  const badFormat = await POST(proofRequest("BCA_VA", "DP_50", new File(["text"], "proof.txt", { type: "text/plain" })));
  const tooLarge = await POST(proofRequest("BCA_VA", "DP_50", new File([new Uint8Array(5 * 1024 * 1024 + 1)], "proof.png", { type: "image/png" })));
  expect(badFormat.status).toBe(400);
  expect(tooLarge.status).toBe(400);
  expect(mocks.upload).not.toHaveBeenCalled();
});

it("keeps the order pending when proof storage fails", async () => {
  mocks.method.mockResolvedValue({ data: { id: "method-bca" } });
  mocks.upload.mockResolvedValue({ error: { message: "storage unavailable" } });
  const response = await POST(proofRequest());
  expect(response.status).toBe(500);
  expect(mocks.proofInsert).not.toHaveBeenCalled();
  expect(mocks.orderUpdate).not.toHaveBeenCalled();
});

it("removes the uploaded file and keeps the order pending when proof persistence fails", async () => {
  mocks.method.mockResolvedValue({ data: { id: "method-bca" } });
  mocks.proofInsert.mockResolvedValue({ error: { message: "database unavailable" } });
  const response = await POST(proofRequest());
  expect(response.status).toBe(500);
  expect(mocks.remove).toHaveBeenCalledOnce();
  expect(mocks.orderUpdate).not.toHaveBeenCalled();
});

it("requires payment selection columns before accepting a proof", async () => {
  mocks.method.mockResolvedValue({ data: { id: "method-bca" } });
  mocks.proofInsert
    .mockResolvedValueOnce({
      error: {
        code: "42703",
        message: "column PaymentProof.paymentMethodCode does not exist",
      },
    })
    .mockResolvedValueOnce({ error: null });

  const response = await POST(proofRequest());
  expect(response.status).toBe(500);
  expect(mocks.proofInsert).toHaveBeenCalledTimes(1);
  expect(mocks.orderUpdate).not.toHaveBeenCalled();
});
