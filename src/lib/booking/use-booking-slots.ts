"use client";

import { useEffect, useState } from "react";
import type { SlotOption } from "./slot-engine";

type Availability = {
  isOpen: boolean;
  reason: "OK" | "OUT_OF_RANGE" | "CLOSED" | "FULL_BOOKED";
  remainingQuota: number;
  slotOptions: SlotOption[];
};
type SlotState = Availability & {
  key: string | null; error: boolean; selected: string; selectionCleared: boolean;
};

/** A selection is usable only after this exact request has been validated. */
export function useBookingSlots({ date, duration, people }: { date: string; duration: number; people: number }) {
  const signature = `${date}:${duration}:${people}`;
  const [request, setRequest] = useState({ signature, revision: 0 });
  // Invalidate even when revisiting an earlier set of parameters before its
  // replacement response arrives. Updating derived state here prevents a frame
  // with usable stale options before an effect could mark them as loading.
  if (request.signature !== signature) {
    setRequest({ signature, revision: request.revision + 1 });
  }
  const key = `${signature}:${request.revision}`;
  const [state, setState] = useState<SlotState>({
    key: null, isOpen: true, reason: "OK", remainingQuota: 0,
    slotOptions: [], error: false, selected: "", selectionCleared: false,
  });

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/slots?date=${encodeURIComponent(date)}&duration=${duration}&people=${people}`, {
      signal: controller.signal, cache: "no-store",
    }).then(async response => {
      if (!response.ok) throw new Error("Availability unavailable");
      const data = await response.json() as Availability;
      if (!Array.isArray(data.slotOptions)) throw new Error("Invalid availability response");
      if (controller.signal.aborted) return;
      setState(previous => {
        const valid = data.slotOptions.some(slot => slot.time === previous.selected && slot.available);
        return {
          ...data, key, error: false, selected: valid ? previous.selected : "",
          selectionCleared: previous.selectionCleared || Boolean(previous.selected && !valid),
        };
      });
    }).catch(() => {
      if (controller.signal.aborted) return;
      setState(previous => ({ ...previous, key, error: true, slotOptions: [], selected: "",
        selectionCleared: previous.selectionCleared || Boolean(previous.selected) }));
    });
    return () => controller.abort();
  }, [date, duration, people, key]);

  useEffect(() => {
    const refresh = () => setRequest(previous => ({ ...previous, revision: previous.revision + 1 }));
    const onVisible = () => { if (!document.hidden) refresh(); };
    const interval = window.setInterval(onVisible, 30_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const loading = state.key !== key;
  return {
    loading, error: !loading && state.error,
    options: loading ? [] : state.slotOptions,
    startTime: loading ? "" : state.selected,
    reason: loading ? "OK" : state.reason,
    remainingQuota: state.remainingQuota,
    selectionCleared: state.selectionCleared,
    select(time: string) {
      setState(previous => previous.key === key && !previous.error && previous.slotOptions.some(slot => slot.time === time && slot.available)
        ? { ...previous, selected: time, selectionCleared: false } : previous);
    },
    retry(clearSelection = false) {
      if (clearSelection) setState(previous => ({ ...previous, selected: "", selectionCleared: true }));
      setRequest(previous => ({ ...previous, revision: previous.revision + 1 }));
    },
  };
}
