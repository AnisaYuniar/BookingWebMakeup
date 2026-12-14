"use client";

import React, { useId } from "react";
import { CheckCircle } from "@phosphor-icons/react";
import type { SlotOption } from "@/lib/booking/slot-engine";
import type { BookingScheduleDictionary } from "@/lib/i18n/booking-schedule";

export function BookingTimeGrid({ options, value, onChange, loading, error, onRetry, labels }: {
  options: SlotOption[]; value: string; onChange: (time: string) => void;
  loading: boolean; error: boolean; onRetry: () => void; labels: BookingScheduleDictionary;
}) {
  const id = useId();
  return (
    <fieldset className="min-w-0" aria-busy={loading} aria-describedby={`${id}-hint`}>
      <legend id={`${id}-label`} className="font-mono text-xs uppercase tracking-[0.1em] text-muted">{labels.time}</legend>
      <p id={`${id}-hint`} className="mt-2 text-xs leading-relaxed text-muted">{labels.chooseTime}</p>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-muted" aria-hidden="true">
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full border border-ink/40" />{labels.available}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-accent" />{labels.selected}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-neutral-400" />{labels.unavailable}</span>
      </div>
      <div role="status" className="mt-3 text-sm text-muted">
        {loading ? labels.loading : !error && !options.some(slot => slot.available) ? labels.empty : ""}
      </div>
      {loading && <div className="mt-3 grid grid-cols-3 gap-2" aria-hidden="true">{Array.from({ length: 9 }, (_, index) => <div key={index} className="h-[76px] rounded-xl border border-hairline bg-surface" />)}</div>}
      {error && <div role="alert" className="mt-3 rounded-xl border border-hairline bg-ground p-4 text-sm text-ink">
        <p>{labels.error}</p><button type="button" onClick={onRetry} className="mt-2 min-h-11 underline decoration-accent underline-offset-4 focus-visible:outline-2 focus-visible:outline-accent">{labels.retry}</button>
      </div>}
      {!loading && !error && <div role="radiogroup" aria-labelledby={`${id}-label`} className="mt-3 grid grid-cols-3 gap-2 @min-[480px]:grid-cols-4">
        {options.map(slot => (
          <label key={slot.time} className={`relative block ${slot.available ? "cursor-pointer" : "cursor-not-allowed"}`}>
            <input type="radio" name="startTime" value={slot.time} checked={value === slot.time} disabled={!slot.available}
              onChange={() => onChange(slot.time)} className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-[inherit] opacity-0"
              aria-label={`${slot.time} WIB, ${slot.reason ? labels.reasons[slot.reason] : value === slot.time ? labels.selected : labels.available}`} />
            <span data-unavailable={!slot.available} className="booking-time-option flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-xl border border-hairline bg-ground px-1 py-3 text-center text-ink transition-colors peer-enabled:hover:border-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent peer-checked:border-accent peer-checked:bg-accent peer-checked:text-on-accent motion-reduce:transition-none">
              <span className="inline-flex items-center gap-1 font-mono text-sm font-medium tabular-nums">{value === slot.time && <CheckCircle size={12} weight="fill" aria-hidden="true" />}{slot.time}</span>
              <span className="max-w-full text-[10px] leading-snug">{slot.reason ? labels.reasons[slot.reason] : value === slot.time ? labels.selected : labels.available}</span>
            </span>
          </label>
        ))}
      </div>}
    </fieldset>
  );
}
