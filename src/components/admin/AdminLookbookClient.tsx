"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "@phosphor-icons/react";
import {
  toggleLookbookPublishedAction,
  upsertLookbookAction,
} from "@/app/actions/admin";

export type AdminLookbookRow = {
  id: string;
  slug: string;
  titleId: string;
  titleEn: string;
  styleTag: "REGULAR" | "SPECIAL_OCCASION" | "ADD_ON";
  summaryId: string;
  summaryEn: string;
  imageUrl: string;
  packageId: string;
  sortOrder: number;
  isPublished: boolean;
};

export function AdminLookbookClient({
  items,
  packageOptions,
}: {
  items: AdminLookbookRow[];
  packageOptions: { id: string; nameId: string }[];
}) {
  const router = useRouter();
  const defaultPkg = packageOptions[0]?.id ?? "pkg-graduation";
  const [form, setForm] = useState<{
    id?: string;
    slug: string;
    titleId: string;
    titleEn: string;
    styleTag: AdminLookbookRow["styleTag"];
    summaryId: string;
    summaryEn: string;
    imageUrl: string;
    packageId: string;
    sortOrder: number;
  }>({
    slug: "",
    titleId: "",
    titleEn: "",
    styleTag: "REGULAR",
    summaryId: "",
    summaryEn: "",
    imageUrl: "/images/look-bridal-silk.jpg",
    packageId: defaultPkg,
    sortOrder: items.length + 1,
  });
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleEdit = (item: AdminLookbookRow) => {
    setForm({
      id: item.id,
      slug: item.slug,
      titleId: item.titleId,
      titleEn: item.titleEn,
      styleTag: item.styleTag,
      summaryId: item.summaryId,
      summaryEn: item.summaryEn,
      imageUrl: item.imageUrl,
      packageId: item.packageId,
      sortOrder: item.sortOrder,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await upsertLookbookAction({
        ...form,
        sortOrder: Number(form.sortOrder),
        isPublished: true,
      });
      setFeedback(res.message ?? "Tersimpan.");
      if (res.ok) {
        setForm({
          slug: "",
          titleId: "",
          titleEn: "",
          styleTag: "REGULAR",
          summaryId: "",
          summaryEn: "",
          imageUrl: "/images/look-bridal-silk.jpg",
          packageId: defaultPkg,
          sortOrder: items.length + 2,
        });
        router.refresh();
      }
    });
  };

  const handleToggle = (item: AdminLookbookRow) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleLookbookPublishedAction(item.id, !item.isPublished);
      setFeedback(res.message ?? "Diperbarui.");
      if (res.ok) router.refresh();
    });
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-hairline pb-5">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
          Portfolio Showcase
        </p>
        <h1 className="mt-1 text-2xl font-medium tracking-[-0.02em] text-ink">
          Manajemen Galeri Lookbook
        </h1>
      </div>

      {feedback ? (
        <p role="status" className="border border-ink/25 bg-blush/60 px-4 py-3 text-xs text-ink">
          {feedback}
        </p>
      ) : null}

      <div className="grid gap-8 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-7">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 border border-hairline bg-elevated p-4"
            >
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageUrl}
                  alt={item.titleId}
                  className="h-14 w-12 shrink-0 border border-hairline object-cover"
                />
                <div>
                  <p className="text-sm font-semibold text-ink">{item.titleId}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-muted">
                    {item.styleTag} &middot; {item.packageId}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleEdit(item)}
                  className="h-8 rounded-full border border-hairline px-3 text-xs font-medium text-ink hover:border-ink/40"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleToggle(item)}
                  className={`h-8 rounded-full border px-3 font-mono text-[11px] ${
                    item.isPublished
                      ? "border-accent/40 bg-blush text-ink"
                      : "border-hairline bg-surface text-muted"
                  }`}
                >
                  {item.isPublished ? "PUBLISHED" : "DRAFT"}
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
              {form.id ? `Edit: ${form.titleId}` : "Tambah Lookbook Baru"}
            </h2>
            {form.id ? (
              <button
                type="button"
                onClick={() =>
                  setForm({
                    slug: "",
                    titleId: "",
                    titleEn: "",
                    styleTag: "REGULAR",
                    summaryId: "",
                    summaryEn: "",
                    imageUrl: "/images/look-bridal-silk.jpg",
                    packageId: defaultPkg,
                    sortOrder: items.length + 1,
                  })
                }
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
              placeholder="Slug"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              className="h-9 rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
            />
            <select
              value={form.styleTag}
              onChange={(e) =>
                setForm({
                  ...form,
                  styleTag: e.target.value as AdminLookbookRow["styleTag"],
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
              placeholder="Judul (ID)"
              value={form.titleId}
              onChange={(e) => setForm({ ...form, titleId: e.target.value })}
              className="h-9 rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
            />
            <input
              type="text"
              required
              placeholder="Title (EN)"
              value={form.titleEn}
              onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
              className="h-9 rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
            />
          </div>

          <textarea
            required
            rows={2}
            placeholder="Ringkasan (ID)"
            value={form.summaryId}
            onChange={(e) => setForm({ ...form, summaryId: e.target.value })}
            className="w-full rounded-xl border border-ink/25 bg-ground p-3 text-xs text-ink"
          />
          <textarea
            required
            rows={2}
            placeholder="Summary (EN)"
            value={form.summaryEn}
            onChange={(e) => setForm({ ...form, summaryEn: e.target.value })}
            className="w-full rounded-xl border border-ink/25 bg-ground p-3 text-xs text-ink"
          />

          <select
            value={form.packageId}
            onChange={(e) => setForm({ ...form, packageId: e.target.value })}
            className="h-9 w-full rounded-xl border border-ink/25 bg-ground px-3 text-xs text-ink"
          >
            {packageOptions.map((pkg) => (
              <option key={pkg.id} value={pkg.id}>
                {pkg.nameId}
              </option>
            ))}
          </select>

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
            <span>{form.id ? "Simpan Perubahan" : "Tambah Lookbook"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
