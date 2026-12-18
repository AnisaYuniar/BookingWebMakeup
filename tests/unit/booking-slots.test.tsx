import React, { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useBookingSlots } from "@/lib/booking/use-booking-slots";
import { BOOKING_SLOT_MINUTES } from "@/lib/booking/constants";

let root: Root;
let host: HTMLDivElement;
let current: ReturnType<typeof useBookingSlots>;
const response = (slots = ["07:00", "08:00"]) => ({ isOpen: true, reason: "OK", remainingQuota: 4, slots,
  slotOptions: ["07:00", "08:00", "09:00"].map(time => ({ time, available: slots.includes(time), reason: slots.includes(time) ? null : "BOOKED" })),
});
const json = (body = response()) => new Response(JSON.stringify(body), { status: 200 });
function Harness({ date = "2027-05-15", duration = BOOKING_SLOT_MINUTES }: { date?: string; duration?: number }) {
  const result = useBookingSlots({ date, duration, people: 1 });
  useEffect(() => { current = result; }, [result]);
  return null;
}
async function render(props = {}) { await act(async () => { root.render(<Harness {...props} />); }); }
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
  vi.stubGlobal("fetch", vi.fn(async () => json()));
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

it("requires explicit selection and clears an invalid selection without choosing another hour", async () => {
  await render();
  expect(current.startTime).toBe("");
  expect(current.options.find(s => s.time === "09:00")?.reason).toBe("BOOKED");
  await act(async () => current.select("09:00"));
  expect(current.startTime).toBe("");
  await act(async () => current.select("07:00"));
  expect(current.startTime).toBe("07:00");
  vi.mocked(fetch).mockResolvedValueOnce(json(response(["08:00"])));
  await render({ duration: 180 });
  expect(current.startTime).toBe("");
  expect(current.selectionCleared).toBe(true);
});

it("preserves a still-valid selection after revalidation", async () => {
  await render(); await act(async () => current.select("08:00"));
  await render({ duration: 180 });
  expect(current.startTime).toBe("08:00");
});

it("disables stale results, aborts old requests, and ignores a delayed response", async () => {
  await render(); await act(async () => current.select("07:00"));
  let finish!: (value: Response) => void;
  vi.mocked(fetch).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  await render({ date: "2027-05-16" });
  expect(current.loading).toBe(true);
  expect(current.startTime).toBe("");
  const signal = vi.mocked(fetch).mock.calls.at(-1)?.[1]?.signal;
  vi.mocked(fetch).mockResolvedValueOnce(json(response(["08:00"])));
  await render({ date: "2027-05-17" });
  expect(signal?.aborted).toBe(true);
  await act(async () => finish(json()));
  expect(current.options.find(s => s.time === "07:00")?.available).toBe(false);
});

it("fails closed on network errors and recovers on retry with no automatic selection", async () => {
  vi.mocked(fetch).mockRejectedValueOnce(new Error("offline"));
  await render();
  expect(current.error).toBe(true);
  expect(current.options).toEqual([]);
  await act(async () => current.retry());
  expect(current.error).toBe(false);
  expect(current.loading).toBe(false);
  expect(current.startTime).toBe("");
});

it("revalidates when returning to a previously loaded date while intervening requests are pending", async () => {
  await render(); await act(async () => current.select("07:00"));
  let finishA!: (value: Response) => void;
  vi.mocked(fetch).mockImplementationOnce(() => new Promise(() => {}));
  await render({ date: "2027-05-16" });
  vi.mocked(fetch).mockImplementationOnce(() => new Promise(resolve => { finishA = resolve; }));
  await render({ date: "2027-05-15" });
  expect(current.loading).toBe(true);
  expect(current.startTime).toBe("");
  expect(current.options).toEqual([]);
  await act(async () => current.select("07:00"));
  expect(current.startTime).toBe("");
  await act(async () => finishA(json(response(["08:00"]))));
  expect(current.loading).toBe(false);
  expect(current.startTime).toBe("");
  expect(current.selectionCleared).toBe(true);
});

it("refreshes a stale choice when the booking page regains focus", async () => {
  await render();
  await act(async () => current.select("07:00"));
  vi.mocked(fetch).mockResolvedValueOnce(json(response(["08:00"])));
  await act(async () => window.dispatchEvent(new Event("focus")));
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(current.startTime).toBe("");
  expect(current.options.find(s => s.time === "07:00")?.reason).toBe("BOOKED");
});

it("polls while the page stays open so another booking becomes unavailable", async () => {
  vi.useFakeTimers();
  await render();
  const visible = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  vi.mocked(fetch).mockResolvedValueOnce(json(response(["08:00"])));
  await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(current.options.find(s => s.time === "07:00")?.reason).toBe("BOOKED");
  visible.mockRestore();
  vi.useRealTimers();
});
