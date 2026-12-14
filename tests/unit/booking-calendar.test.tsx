import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { BookingCalendar } from "@/components/booking/BookingCalendar";

it("supports bounded keyboard navigation across months and explicit date selection", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host); const change = vi.fn();
  await act(async () => root.render(<BookingCalendar value="2027-05-31" min="2027-05-30" max="2027-06-29" locale="en" onChange={change} />));
  const chosen = host.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')!;
  chosen.focus();
  await act(async () => chosen.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
  expect(document.activeElement?.getAttribute("data-date")).toBe("2027-06-01");
  expect(change).not.toHaveBeenCalled();
  await act(async () => (document.activeElement as HTMLButtonElement).click());
  expect(change).toHaveBeenCalledWith("2027-06-01");
  await act(async () => (document.activeElement as HTMLButtonElement).dispatchEvent(new KeyboardEvent("keydown", { key: "PageDown", bubbles: true })));
  expect(document.activeElement?.getAttribute("data-date")).toBe("2027-06-29");
  expect(host.querySelector<HTMLButtonElement>('button[aria-label="Next month"]')?.disabled).toBe(true);
  await act(async () => root.unmount()); host.remove();
});
