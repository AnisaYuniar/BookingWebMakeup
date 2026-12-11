"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "@phosphor-icons/react";
import { formatIdr } from "@/lib/format";
import {
  togglePackageActiveAction,
  upsertPackageAction,
} from "@/app/actions/admin";

export type AdminPackageRow = {
  id: string;
  slug: string;
  nameId: string;
  nameEn: string;
  category: "REGULAR" | "SPECIAL_OCCASION" | "ADD_ON";
  descriptionId: string;
  descriptionEn: string;
  priceIdr: number;
  durationMinutes: number;
  bufferMinutes: number;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
};

const EMPTY_FORM: Omit<AdminPackageRow, "id" | "isActive"> & { id?: string } = {
  slug: "",
  nameId: "",
  nameEn: "",
  category: "REGULAR",
  descriptionId: "",
  descriptionEn: "",
  priceIdr: 250000,
  durationMinutes: 60,
  bufferMinutes: 20,
  imageUrl: "/images/GRADUATION.JPG",
  sortOrder: 10,
};

export function AdminPackagesClient({
  packages,
}: {
  packages: AdminPackageRow[];
}) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY_FORM);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleEdit = (pkg: AdminPackageRow) => {
    setForm({
      id: pkg.id,
      slug: pkg.slug,
      nameId: pkg.nameId,
      nameEn: pkg.nameEn,
      category: pkg.category,
      descriptionId: pkg.descriptionId,
      descriptionEn: pkg.descriptionEn,
      priceIdr: pkg.priceIdr,
      durationMinutes: pkg.durationMinutes,
      bufferMinutes: pkg.bufferMinutes,
      imageUrl: pkg.imageUrl,
      sortOrder: pkg.sortOrder,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await upsertPackageAction({
        ...form,
        priceIdr: Number(form.priceIdr),
        durationMinutes: Number(form.durationMinutes),
        bufferMinutes: Number(form.bufferMinutes),
        sortOrder: Number(form.sortOrder),
        isActive: true,
      });
      setFeedback(res.message ?? "Tersimpan.");
      if (res.ok) {
        setForm(EMPTY_FORM);
        router.refresh();
      }
    });
  };

  const handleToggle = (pkg: AdminPackageRow) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await togglePackageActiveAction(pkg.id, !pkg.isActive);
      setFeedback(res.message ?? "Diperbarui.");
      if (res.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-hairline pb-5">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
          Service Catalog
        </p>
        <h1 className="mt-1 text-2xl font-medium tracking-[-0.02em] text-ink">
          Manajemen Paket Makeup
        </h1>
      </div>

      {feedback ? (
        <p role="status" className="border border-ink/25 bg-blush/60 px-4 py-3 text-xs text-ink">
          {feedback}
        </p>
      ) : null}

      <div className="grid gap-8 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-7">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="flex flex-wrap items-center justify-between gap-4 border border-hairline bg-elevated p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-ink">{pkg.nameId}</p>
                  <span className="rounded-full border border-hairline px-2.5 py-0.5 font-mono text-[10px]">
                    {pkg.category}
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs tabular-nums text-muted">
                  {formatIdr(pkg.priceIdr)} &middot; {pkg.durationMinutes} min (+
                  {pkg.bufferMinutes} min buffer)
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleEdit(pkg)}
                  className="h-8 rounded-full border border-hairline px-3 text-xs font-medium text-ink hover:border-ink/40"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleToggle(pkg)}
                  className={`h-8 rounded-full border px-3 font-mono text-[11px] ${pkg.isActive
                      ? "border-accent/40 bg-blush text-ink"
                      : "border-hairline bg-surface text-muted"
                    }`}
                >
                  {pkg.isActive ? "ACTIVE" : "INACTIVE"}
                </button>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-3 border border-hairline bg-elevated p-5 xl:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs uppercase tracking-[0.12em] text-ink">
              {form.id ? `Edit: ${form.nameId}` : "Tambah Paket Baru"}
            </h2>
            {form.id ? (
              <button
                type="button"
                onClick={() => setForm(EMPTY_FORM)}
                className="font-mono text-[11px] text-accent underline"
              >
                Reset
              </button>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Slug (mis. bridal-soft)"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              className="h-9 rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
            />
            <select
              value={form.category}
              onChange={(e) =>
                setForm({
                  ...form,
                  category: e.target.value as AdminPackageRow["category"],
                })
              }
              className="h-9 rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
            >
              <option value="REGULAR">REGULAR</option>
              <option value="SPECIAL_OCCASION">SPECIAL_OCCASION</option>
              <option value="ADD_ON">ADD_ON</option>
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Nama (ID)"
              value={form.nameId}
              onChange={(e) => setForm({ ...form, nameId: e.target.value })}
              className="h-9 rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
            />
            <input
              type="text"
              required
              placeholder="Name (EN)"
              value={form.nameEn}
              onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
              className="h-9 rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
            />
          </div>

          <textarea
            required
            rows={2}
            placeholder="Deskripsi (ID)"
            value={form.descriptionId}
            onChange={(e) => setForm({ ...form, descriptionId: e.target.value })}
            className="w-full rounded-xl border border-ink/25 bg-ground p-3 text-xs text-ink"
          />
          <textarea
            required
            rows={2}
            placeholder="Description (EN)"
            value={form.descriptionEn}
            onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
            className="w-full rounded-xl border border-ink/25 bg-ground p-3 text-xs text-ink"
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-mono text-[10px] uppercase text-muted">
                Harga (IDR)
              </label>
              <input
                type="number"
                required
                min={1000}
                value={form.priceIdr}
                onChange={(e) =>
                  setForm({ ...form, priceIdr: Number(e.target.value) })
                }
                className="mt-1 h-9 w-full rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-muted">
                Durasi (m)
              </label>
              <input
                type="number"
                required
                min={5}
                value={form.durationMinutes}
                onChange={(e) =>
                  setForm({ ...form, durationMinutes: Number(e.target.value) })
                }
                className="mt-1 h-9 w-full rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-muted">
                Buffer (m)
              </label>
              <input
                type="number"
                required
                min={0}
                value={form.bufferMinutes}
                onChange={(e) =>
                  setForm({ ...form, bufferMinutes: Number(e.target.value) })
                }
                className="mt-1 h-9 w-full rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Image URL"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              className="h-9 rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink sm:col-span-2"
            />
            <input
              type="number"
              required
              min={0}
              placeholder="Urutan"
              value={form.sortOrder}
              onChange={(e) =>
                setForm({ ...form, sortOrder: Number(e.target.value) })
              }
              className="h-9 rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-on-accent hover:bg-accent-hover disabled:opacity-60"
          >
            <Plus size={14} aria-hidden="true" />
            <span>{form.id ? "Simpan Perubahan" : "Tambah Paket"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
