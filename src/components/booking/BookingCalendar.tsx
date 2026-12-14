"use client";

import React, { useRef, useState } from "react";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { bookingScheduleId, bookingScheduleEn } from "@/lib/i18n/booking-schedule";

function asDate(value: string) { return new Date(`${value}T00:00:00Z`); }
function ymd(value: Date) { return value.toISOString().slice(0, 10); }
function shiftMonth(value: string, delta: number) {
  const date = asDate(value);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + delta + 1, 0)).getUTCDate();
  return ymd(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + delta, Math.min(date.getUTCDate(), last))));
}

export function BookingCalendar({ value, min, max, locale, onChange }: {
  value: string; min: string; max: string; locale: "id" | "en"; onChange: (date: string) => void;
}) {
  const labels = locale === "id" ? bookingScheduleId : bookingScheduleEn;
  const [view, setView] = useState({ value, month: value.slice(0, 7), focused: value });
  // Synchronize externally controlled changes without moving keyboard focus.
  if (view.value !== value) setView({ value, month: value.slice(0, 7), focused: value });
  const pendingFocus = useRef<string | null>(null);
  const first = asDate(`${view.month}-01`);
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7;
  const dateLocale = locale === "id" ? "id-ID" : "en-US";
  const label = new Intl.DateTimeFormat(dateLocale, { month: "long", year: "numeric", timeZone: "UTC" }).format(first);
  const clamp = (date: string) => date < min ? min : date > max ? max : date;
  const move = (delta: number) => {
    const next = clamp(shiftMonth(view.focused, delta));
    setView({ value, month: next.slice(0, 7), focused: next });
  };
  function handleKey(event: React.KeyboardEvent<HTMLButtonElement>, date: string) {
    const current = asDate(date);
    const weekday = (current.getUTCDay() + 6) % 7;
    const deltas: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -weekday, End: 6 - weekday };
    let target: string;
    if (event.key === "PageUp" || event.key === "PageDown") target = shiftMonth(date, event.key === "PageUp" ? -1 : 1);
    else if (event.key in deltas) { current.setUTCDate(current.getUTCDate() + deltas[event.key]); target = ymd(current); }
    else return;
    event.preventDefault(); target = clamp(target); pendingFocus.current = target;
    setView({ value, month: target.slice(0, 7), focused: target });
  }
  const weekdays = locale === "id" ? ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return (
    <div className="min-w-0" role="group" aria-label={labels.calendar}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <button type="button" disabled={view.month <= min.slice(0, 7)} onClick={() => move(-1)} aria-label={labels.previousMonth} className="inline-flex size-11 items-center justify-center rounded-full border border-hairline text-ink hover:bg-blush focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:text-muted disabled:opacity-40"><CaretLeft size={18} aria-hidden="true" /></button>
        <span aria-live="polite" className="font-serif text-2xl capitalize text-ink">{label}</span>
        <button type="button" disabled={view.month >= max.slice(0, 7)} onClick={() => move(1)} aria-label={labels.nextMonth} className="inline-flex size-11 items-center justify-center rounded-full border border-hairline text-ink hover:bg-blush focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:text-muted disabled:opacity-40"><CaretRight size={18} aria-hidden="true" /></button>
      </div>
      <div role="grid" aria-label={label}>
        <div role="row" className="grid grid-cols-7 text-center font-mono text-[10px] uppercase text-muted">{weekdays.map(day => <span role="columnheader" key={day} className="pb-3">{day}</span>)}</div>
        {Array.from({ length: Math.ceil((offset + days) / 7) }, (_, week) => (
          <div role="row" className="grid grid-cols-7 gap-px" key={week}>
            {Array.from({ length: 7 }, (_, weekday) => {
              const day = week * 7 + weekday - offset + 1;
              if (day < 1 || day > days) return <span role="gridcell" key={weekday} />;
              const date = `${view.month}-${String(day).padStart(2, "0")}`;
              const disabled = date < min || date > max;
              return <div role="gridcell" aria-selected={date === value} key={date} className="min-w-0">
                <button type="button" data-date={date} disabled={disabled} aria-pressed={date === value}
                  aria-label={new Intl.DateTimeFormat(dateLocale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(asDate(date))}
                  tabIndex={!disabled && date === view.focused ? 0 : -1}
                  ref={element => { if (element && pendingFocus.current === date) { pendingFocus.current = null; element.focus(); } }}
                  onFocus={() => setView(previous => ({ ...previous, focused: date }))}
                  onKeyDown={event => handleKey(event, date)} onClick={() => onChange(date)}
                  className="my-0.5 flex min-h-11 w-full items-center justify-center rounded-full font-mono text-xs text-ink transition-colors hover:bg-blush focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent aria-pressed:bg-accent aria-pressed:text-on-accent disabled:cursor-not-allowed disabled:text-muted disabled:opacity-40 motion-reduce:transition-none"
                >{day}</button>
              </div>;
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
