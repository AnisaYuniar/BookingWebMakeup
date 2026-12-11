"use client";

import React, { useState } from "react";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";

export function BookingCalendar({ value, min, max, locale, onChange }: {
  value: string;
  min: string;
  max: string;
  locale: "id" | "en";
  onChange: (date: string) => void;
}) {
  const [month, setMonth] = useState(value.slice(0, 7));
  const first = new Date(`${month}-01T00:00:00Z`);
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7;
  const label = new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(first);
  const move = (delta: number) => {
    const next = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + delta, 1));
    setMonth(next.toISOString().slice(0, 7));
  };
  return (
    <div className="mt-2 rounded-xl border border-hairline bg-ground p-3" role="group" aria-label={locale === "id" ? "Kalender tanggal acara" : "Event date calendar"}>
      <div className="flex items-center justify-between pb-3">
        <button type="button" disabled={month <= min.slice(0, 7)} onClick={() => move(-1)} aria-label={locale === "id" ? "Bulan sebelumnya" : "Previous month"}><CaretLeft size={18} /></button>
        <span className="text-sm font-medium capitalize">{label}</span>
        <button type="button" disabled={month >= max.slice(0, 7)} onClick={() => move(1)} aria-label={locale === "id" ? "Bulan berikutnya" : "Next month"}><CaretRight size={18} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted">{(locale === "id" ? ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]).map(day => <span key={day}>{day}</span>)}</div>
      <div className="mt-2 grid grid-cols-7 gap-1">{Array.from({ length: offset }, (_, index) => <span key={`empty-${index}`} />)}{Array.from({ length: days }, (_, index) => {
        const date = `${month}-${String(index + 1).padStart(2, "0")}`;
        return <button key={date} type="button" disabled={date < min || date > max} aria-pressed={date === value} onClick={() => onChange(date)} className="h-9 rounded-lg text-xs hover:bg-blush aria-pressed:bg-accent aria-pressed:text-on-accent disabled:opacity-30">{index + 1}</button>;
      })}</div>
    </div>
  );
}
