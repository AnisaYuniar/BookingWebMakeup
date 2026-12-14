import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { BookingTimeGrid } from "@/components/booking/BookingTimeGrid";
import { bookingScheduleEn } from "@/lib/i18n/booking-schedule";

it("shows booked hours with visible reasons and exposes only available hours as choices", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host); const choose = vi.fn();
  await act(async () => root.render(<BookingTimeGrid labels={bookingScheduleEn} value="" onChange={choose} loading={false} error={false} onRetry={() => {}} options={[
    { time: "07:00", available: true, reason: null },
    { time: "07:30", available: false, reason: "BOOKED" },
  ]} />));
  const available = host.querySelector<HTMLInputElement>('input[value="07:00"]')!;
  const booked = host.querySelector<HTMLInputElement>('input[value="07:30"]')!;
  expect(available.checked).toBe(false);
  expect(booked.disabled).toBe(true);
  expect(booked.closest("label")?.textContent).toContain("Already booked");
  await act(async () => available.click());
  expect(choose).toHaveBeenCalledWith("07:00");
  await act(async () => root.unmount()); host.remove();
});
