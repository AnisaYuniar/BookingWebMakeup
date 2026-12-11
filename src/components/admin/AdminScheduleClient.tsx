"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash } from "@phosphor-icons/react";
import {
  createBlockedWindowAction,
  deleteBlockedWindowAction,
  updateWorkingScheduleAction,
} from "@/app/actions/admin";

export type WorkingScheduleRow = {
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
};

export type BlockedWindowRow = {
  id: string;
  startAt: string;
  endAt: string;
  reason: string;
};

const DAY_NAMES = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

export function AdminScheduleClient({
  schedules,
  blockedWindows,
}: {
  schedules: WorkingScheduleRow[];
  blockedWindows: BlockedWindowRow[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<WorkingScheduleRow[]>(schedules);
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const updateRow = (
    dayOfWeek: number,
    patch: Partial<WorkingScheduleRow>,
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.dayOfWeek === dayOfWeek ? { ...r, ...patch } : r)),
    );
  };

  const handleSaveDay = (row: WorkingScheduleRow) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateWorkingScheduleAction(row);
      setFeedback(res.message ?? "Tersimpan.");
      if (res.ok) router.refresh();
    });
  };

  const handleCreateBlock = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createBlockedWindowAction({ startAt, endAt, reason });
      setFeedback(res.message ?? "Tersimpan.");
      if (res.ok) {
        setStartAt("");
        setEndAt("");
        setReason("");
        router.refresh();
      }
    });
  };

  const handleDeleteBlock = (id: string) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteBlockedWindowAction(id);
      setFeedback(res.message ?? "Dihapus.");
      if (res.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-hairline pb-5">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
          Studio Hours & Holidays
        </p>
        <h1 className="mt-1 text-2xl font-medium tracking-[-0.02em] text-ink">
          Jam Operasional & Blokir Tanggal
        </h1>
      </div>

      {feedback ? (
        <p role="status" className="border border-ink/25 bg-blush/60 px-4 py-3 text-xs text-ink">
          {feedback}
        </p>
      ) : null}

      <div className="grid gap-8 xl:grid-cols-12">
        <section className="border border-hairline bg-elevated p-5 xl:col-span-7">
          <h2 className="font-mono text-xs uppercase tracking-[0.12em] text-ink">
            Jadwal Mingguan (Mendukung Slot Subuh)
          </h2>

          <div className="mt-4 divide-y divide-hairline">
            {rows.map((row) => (
              <div
                key={row.dayOfWeek}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <label className="flex min-w-28 items-center gap-2 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={row.isOpen}
                    onChange={(e) =>
                      updateRow(row.dayOfWeek, { isOpen: e.target.checked })
                    }
                    className="h-4 w-4 accent-accent"
                  />
                  <span>{DAY_NAMES[row.dayOfWeek] ?? `Hari ${row.dayOfWeek}`}</span>
                </label>

                <div className="flex items-center gap-2 font-mono text-xs">
                  <input
                    type="time"
                    aria-label={`Jam buka ${DAY_NAMES[row.dayOfWeek] ?? `Hari ${row.dayOfWeek}`}`}
                    value={row.openTime}
                    disabled={!row.isOpen}
                    onChange={(e) =>
                      updateRow(row.dayOfWeek, { openTime: e.target.value })
                    }
                    className="h-9 rounded-lg border border-ink/25 bg-ground px-2.5 text-ink disabled:opacity-50"
                  />
                  <span className="text-muted">-</span>
                  <input
                    type="time"
                    aria-label={`Jam tutup ${DAY_NAMES[row.dayOfWeek] ?? `Hari ${row.dayOfWeek}`}`}
                    value={row.closeTime}
                    disabled={!row.isOpen}
                    onChange={(e) =>
                      updateRow(row.dayOfWeek, { closeTime: e.target.value })
                    }
                    className="h-9 rounded-lg border border-ink/25 bg-ground px-2.5 text-ink disabled:opacity-50"
                  />
                </div>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleSaveDay(row)}
                  className="h-9 rounded-full border border-ink/25 px-4 text-xs font-medium text-ink hover:border-accent hover:text-accent disabled:opacity-60"
                >
                  Simpan
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-5 xl:col-span-5">
          <form
            onSubmit={handleCreateBlock}
            className="space-y-3 border border-hairline bg-elevated p-5"
          >
            <h2 className="font-mono text-xs uppercase tracking-[0.12em] text-ink">
              Tambah Blokir Cuti / Event
            </h2>

            <div>
              <label
                htmlFor="block-start-at"
                className="block font-mono text-[11px] uppercase text-muted"
              >
                Mulai
              </label>
              <input
                id="block-start-at"
                type="datetime-local"
                required
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
              />
            </div>

            <div>
              <label
                htmlFor="block-end-at"
                className="block font-mono text-[11px] uppercase text-muted"
              >
                Selesai
              </label>
              <input
                id="block-end-at"
                type="datetime-local"
                required
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
              />
            </div>

            <div>
              <label
                htmlFor="block-reason"
                className="block font-mono text-[11px] uppercase text-muted"
              >
                Alasan
              </label>
              <input
                id="block-reason"
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Cuti keluarga / Event luar kota"
                className="mt-1 h-10 w-full rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-on-accent hover:bg-accent-hover disabled:opacity-60"
            >
              <Plus size={14} aria-hidden="true" />
              <span>Blokir Rentang Waktu</span>
            </button>
          </form>

          <div className="border border-hairline bg-elevated p-5">
            <h3 className="font-mono text-xs uppercase tracking-[0.12em] text-ink">
              Daftar Blokir Aktif ({blockedWindows.length})
            </h3>
            {blockedWindows.length === 0 ? (
              <p className="mt-3 text-xs text-muted">Belum ada jadwal yang diblokir.</p>
            ) : (
              <ul className="mt-3 divide-y divide-hairline">
                {blockedWindows.map((b) => (
                  <li
                    key={b.id}
                    className="flex items-start justify-between gap-3 py-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-ink">{b.reason}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted">
                        {new Date(b.startAt).toLocaleString("id-ID")} -{" "}
                        {new Date(b.endAt).toLocaleString("id-ID")}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDeleteBlock(b.id)}
                      aria-label={`Hapus ${b.reason}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-hairline text-muted hover:border-accent hover:text-accent"
                    >
                      <Trash size={14} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
