import { expect, it, vi } from "vitest";
import { claimGuestTicketIfVerified } from "@/lib/booking/claim-guest-ticket";

function database() {
  const result = vi.fn().mockResolvedValue({ data: { id: "order-1" }, error: null });
  const chain = { is: vi.fn(), eq: vi.fn(), ilike: vi.fn(), select: vi.fn(), maybeSingle: result };
  chain.is.mockReturnValue(chain);
  chain.eq.mockReturnValue(chain);
  chain.ilike.mockReturnValue(chain);
  chain.select.mockReturnValue(chain);
  const update = vi.fn().mockReturnValue(chain);
  const from = vi.fn().mockReturnValue({ update });
  return { client: { from }, update, chain };
}

const guestOrder = { id: "order-1", trackingCode: "NCHA-LOCAL01", userId: null, customerEmail: "guest@example.test" };
const verifiedAccount = { user: { id: "user-1", email: "guest@example.test", email_confirmed_at: "2026-12-11T00:00:00Z" }, profile: { email: "guest@example.test" } };

it("claims an unowned guest ticket with the verified matching email", async () => {
  const db = database();
  const claimed = await claimGuestTicketIfVerified(db.client as never, guestOrder as never, verifiedAccount as never);
  expect(claimed).toBe(true);
  expect(db.update).toHaveBeenCalledWith(expect.objectContaining({ userId: "user-1" }));
  expect(db.chain.is).toHaveBeenCalledWith("userId", null);
  expect(db.chain.eq).toHaveBeenCalledWith("trackingCode", "NCHA-LOCAL01");
});

it("does not claim tickets for an unverified, auto-confirmed, or different account", async () => {
  const db = database();
  expect(await claimGuestTicketIfVerified(db.client as never, guestOrder as never, { ...verifiedAccount, user: { ...verifiedAccount.user, email_confirmed_at: null } } as never)).toBe(false);
  expect(await claimGuestTicketIfVerified(db.client as never, guestOrder as never, { ...verifiedAccount, user: { ...verifiedAccount.user, app_metadata: { auto_confirmed: true } } } as never)).toBe(false);
  expect(await claimGuestTicketIfVerified(db.client as never, guestOrder as never, { ...verifiedAccount, user: { ...verifiedAccount.user, email: "other@example.test" } } as never)).toBe(false);
  expect(await claimGuestTicketIfVerified(db.client as never, guestOrder as never, { ...verifiedAccount, user: { ...verifiedAccount.user, email: undefined }, profile: { email: "guest@example.test" } } as never)).toBe(false);
  expect(db.update).not.toHaveBeenCalled();
});
