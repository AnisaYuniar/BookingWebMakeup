import React, { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useGuestTicket, guestTicketHref } from "@/lib/booking/use-guest-ticket";
import { DEMO_TICKET } from "@/lib/booking/tickets";

let current: ReturnType<typeof useGuestTicket>;
let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
function Probe({ code }: { code: string }) {
  const state = useGuestTicket(code);
  useEffect(() => { current = state; }, [state]);
  return <span>{state.ticket?.customerName ?? state.summary?.code ?? "loading"}</span>;
}
const render = (code: string) => act(async () => { root.render(<Probe code={code} />); });
const response = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

beforeEach(() => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  sessionStorage.clear();
  window.history.replaceState({}, "", "/track/NCHA-ONE");
  container = document.createElement("div");
  root = createRoot(container);
});
afterEach(async () => { await act(async () => root.unmount()); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("keeps only code and status from public responses", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => response({ summary: { code: "NCHA-ONE", status: "EXPIRED", customerName: "private" } })));
  await render("NCHA-ONE");
  expect(current.summary).toEqual({ code: "NCHA-ONE", status: "EXPIRED" });
  expect(current.ticket).toBeNull();
  expect(container.textContent).not.toContain("private");
});

it("removes URL tokens, persists access, and falls back to public status after a forbidden token", async () => {
  window.history.replaceState({ preserved: true }, "", "/track/NCHA-ONE?token=invalid#status");
  const fetcher = vi.fn(async (_url: string, options?: RequestInit) => options?.method === "POST"
    ? response({ error: "forbidden" }, 403) : response({ summary: { code: "NCHA-ONE", status: "WAITING_VERIFICATION" } }));
  vi.stubGlobal("fetch", fetcher);
  await render("NCHA-ONE");
  expect(location.search).toBe("");
  expect(location.hash).toBe("#status");
  expect(history.state.preserved).toBe(true);
  expect(sessionStorage.getItem("nicha-token-NCHA-ONE")).toBeNull();
  expect(current.token).toBeNull();
  expect(current.summary?.status).toBe("WAITING_VERIFICATION");
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it("aborts old requests and never renders another ticket while the code changes", async () => {
  let resolveOld!: (value: Response) => void;
  let oldSignal: AbortSignal | undefined;
  sessionStorage.setItem("nicha-token-NCHA-ONE", "secret");
  vi.stubGlobal("fetch", vi.fn((url: string, options?: RequestInit) => {
    if (options?.method === "POST") {
      oldSignal = options.signal as AbortSignal;
      return new Promise<Response>(resolve => { resolveOld = resolve; });
    }
    return Promise.resolve(response({ summary: { code: "NCHA-TWO", status: "COMPLETED" } }));
  }));
  await render("NCHA-ONE");
  await render("NCHA-TWO");
  expect(oldSignal?.aborted).toBe(true);
  await act(async () => resolveOld(response({ ticket: { ...DEMO_TICKET, code: "NCHA-ONE", customerName: "Old private name" } })));
  expect(current.ticket).toBeNull();
  expect(current.summary?.code).toBe("NCHA-TWO");
  expect(container.textContent).not.toContain("Old private name");
});

it("retries network failures manually without polling", async () => {
  const fetcher = vi.fn().mockRejectedValueOnce(new TypeError("offline")).mockResolvedValue(response({ summary: { code: "NCHA-ONE", status: "VERIFIED_PAID" } }));
  vi.stubGlobal("fetch", fetcher);
  await render("NCHA-ONE");
  expect(current.error).toBe("unavailable");
  await act(async () => current.refresh());
  expect(current.error).toBeNull();
  expect(current.summary?.status).toBe("VERIFIED_PAID");
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it("retains confirmed access for manual refresh when browser storage is disabled", async () => {
  window.history.replaceState({}, "", "/track/NCHA-ONE?token=valid");
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
  const fetcher = vi.fn(async (_url: string, options?: RequestInit) => response(options?.method === "POST"
    ? { ticket: { ...DEMO_TICKET, code: "NCHA-ONE" } } : { summary: { code: "NCHA-ONE", status: "PENDING_PAYMENT" } }));
  vi.stubGlobal("fetch", fetcher);
  await render("NCHA-ONE");
  expect(current.ticket?.code).toBe("NCHA-ONE");
  await act(async () => current.refresh());
  expect(current.ticket?.code).toBe("NCHA-ONE");
  expect(fetcher.mock.calls.every(([, options]) => options?.method === "POST")).toBe(true);
});

it("rejects a private response belonging to another ticket", async () => {
  sessionStorage.setItem("nicha-token-NCHA-ONE", "secret");
  vi.stubGlobal("fetch", vi.fn(async () => response({ ticket: { ...DEMO_TICKET, code: "NCHA-OTHER" } })));
  await render("NCHA-ONE");
  expect(current.ticket).toBeNull();
  expect(current.error).toBe("unavailable");
});

it("carries secret access between payment and tracking when storage cannot persist it", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
  expect(guestTicketHref("/guest/payment/NCHA-ONE", "NCHA-ONE", "private-token")).toBe("/guest/payment/NCHA-ONE?token=private-token");
  expect(guestTicketHref("/track/NCHA-ONE", "NCHA-ONE", "private-token")).toBe("/track/NCHA-ONE?token=private-token");
});
