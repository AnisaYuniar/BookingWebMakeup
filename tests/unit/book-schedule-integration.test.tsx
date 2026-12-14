import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { BookShellClient } from "@/components/pages/BookShellClient";
import { CartProvider } from "@/lib/cart/cart-store";
import { LocaleProvider } from "@/lib/i18n/context";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn(async () => {}) }));
vi.mock("@/components/transitions/context", async importOriginal => ({
  ...await importOriginal<typeof import("@/components/transitions/context")>(),
  usePageTransition: () => ({ navigate }),
}));

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); localStorage.clear(); vi.clearAllMocks(); });

it.each(["guest", "account"] as const)("requires and submits a validated custom time in %s checkout", async variant => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  localStorage.setItem("nicha-cart", JSON.stringify([{ packageId: "pkg-graduation", quantity: 1 }]));
  const destination = variant === "guest" ? "/guest/payment/NCHA-TEST?token=secret" : "/dashboard/payment/NCHA-TEST";
  let submitted: Record<string, unknown> | null = null;
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/bookings") {
      submitted = JSON.parse(init!.body as string);
      return new Response(JSON.stringify({ ticket: { code: "NCHA-TEST" }, checkout: { href: destination } }), { status: 201 });
    }
    return new Response(JSON.stringify({ isOpen: true, remainingQuota: 4, reason: "OK", slots: ["07:00"], slotOptions: [
      { time: "07:00", available: true, reason: null }, { time: "07:30", available: false, reason: "BOOKED" },
    ] }));
  }));
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
  try {
    await act(async () => root.render(<LocaleProvider><CartProvider><BookShellClient variant={variant} /></CartProvider></LocaleProvider>));
    const submit = host.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(submit.disabled).toBe(true);
    expect(host.querySelector('input[type="date"], select')).toBeNull();
    await act(async () => host.querySelector<HTMLInputElement>('input[type="radio"][value="07:00"]')!.click());
    expect(submit.disabled).toBe(false);
    await act(async () => host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(submitted).toMatchObject({ startTime: "07:00", serviceLocation: "STUDIO" });
    expect(navigate).toHaveBeenCalledWith(destination);
  } finally { await act(async () => root.unmount()); host.remove(); }
});
