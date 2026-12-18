"use server";

import crypto from "node:crypto";
import { BOOKING_SLOT_MINUTES } from "@/lib/booking/constants";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export type AdminActionResult = {
  ok: boolean;
  message?: string;
};

const verifyPaymentSchema = z.object({
  orderId: z.string().trim().min(1),
  proofId: z.string().trim().min(1).optional(),
  decision: z.enum(["APPROVE", "REJECT"]),
  adminNote: z.string().trim().max(500).optional(),
});

export async function verifyPaymentAction(
  input: z.infer<typeof verifyPaymentSchema>,
): Promise<AdminActionResult> {
  const admin = await assertAdmin();
  const parsed = verifyPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Payload verifikasi tidak valid." };
  }

  const { orderId, proofId, decision, adminNote } = parsed.data;
  if (decision === "REJECT" && (!adminNote || adminNote.length < 3)) {
    return { ok: false, message: "Alasan penolakan wajib diisi (minimal 3 karakter)." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ok: false, message: "Konfigurasi Supabase secret key belum siap." };
  }

  const { data: order } = await supabase
    .from("Order")
    .select("id, status, trackingCode")
    .eq("id", orderId)
    .maybeSingle();

  if (!order) {
    return { ok: false, message: "Order tidak ditemukan." };
  }
  if (order.status !== "WAITING_VERIFICATION") {
    return { ok: false, message: "Order tidak sedang menunggu verifikasi pembayaran." };
  }

  const now = new Date().toISOString();
  const nextStatus = decision === "APPROVE" ? "VERIFIED_PAID" : "PAYMENT_REJECTED";
  const noteText =
    decision === "APPROVE"
      ? adminNote || "Pembayaran terverifikasi oleh admin."
      : adminNote!;

  if (decision === "REJECT") {
    const retryDeadline = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const { error: holdError } = await supabase.from("SlotHold")
      .update({ expiresAt: retryDeadline })
      .eq("orderId", order.id)
      .eq("lockState", "HELD");
    if (holdError) {
      return { ok: false, message: `Gagal memperpanjang slot: ${holdError.message}` };
    }
    const { error: deadlineError } = await supabase.from("Order")
      .update({ expiresAt: retryDeadline })
      .eq("id", order.id)
      .eq("status", "WAITING_VERIFICATION");
    if (deadlineError) {
      return { ok: false, message: `Gagal memperpanjang tiket: ${deadlineError.message}` };
    }
  }

  if (proofId) {
    const { error: proofError } = await supabase
      .from("PaymentProof")
      .update({
        reviewStatus: decision === "APPROVE" ? "APPROVED" : "REJECTED",
        adminNote: noteText,
        reviewedById: admin.user.id,
        reviewedAt: now,
      })
      .eq("id", proofId)
      .eq("orderId", order.id);
    if (proofError) {
      return { ok: false, message: `Gagal memeriksa bukti: ${proofError.message}` };
    }
  }

  const { error: orderErr } = await supabase
    .from("Order")
    .update({ status: nextStatus, updatedAt: now })
    .eq("id", order.id);

  if (orderErr) {
    return { ok: false, message: `Gagal memperbarui status order: ${orderErr.message}` };
  }

  if (decision === "APPROVE") {
    await supabase
      .from("SlotHold")
      .update({ lockState: "CONFIRMED" })
      .eq("orderId", order.id);
  }

  await supabase.from("OrderStatusHistory").insert({
    id: crypto.randomUUID(),
    orderId: order.id,
    changedById: admin.user.id,
    fromStatus: order.status,
    toStatus: nextStatus,
    note: noteText,
  });

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath("/dashboard");

  return {
    ok: true,
    message:
      decision === "APPROVE"
        ? `Order ${order.trackingCode} disetujui & slot dikunci permanen.`
        : `Bukti bayar ${order.trackingCode} ditolak.`,
  };
}

const lifecycleSchema = z.object({
  orderId: z.string().trim().min(1),
  nextStatus: z.enum(["COMPLETED", "CANCELLED"]),
  note: z.string().trim().max(300).optional(),
});

export async function updateOrderStatusAction(
  input: z.infer<typeof lifecycleSchema>,
): Promise<AdminActionResult> {
  const admin = await assertAdmin();
  const parsed = lifecycleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Permintaan perubahan status tidak valid." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ok: false, message: "Konfigurasi Supabase secret key belum siap." };
  }

  const { data: order } = await supabase
    .from("Order")
    .select("id, status, trackingCode")
    .eq("id", parsed.data.orderId)
    .maybeSingle();

  if (!order) {
    return { ok: false, message: "Order tidak ditemukan." };
  }

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("Order")
    .update({ status: parsed.data.nextStatus, updatedAt: now })
    .eq("id", order.id);

  if (error) {
    return { ok: false, message: `Gagal mengubah status: ${error.message}` };
  }

  if (parsed.data.nextStatus === "CANCELLED") {
    await supabase
      .from("SlotHold")
      .update({ lockState: "RELEASED" })
      .eq("orderId", order.id);
  }

  await supabase.from("OrderStatusHistory").insert({
    id: crypto.randomUUID(),
    orderId: order.id,
    changedById: admin.user.id,
    fromStatus: order.status,
    toStatus: parsed.data.nextStatus,
    note:
      parsed.data.note ||
      (parsed.data.nextStatus === "COMPLETED"
        ? "Sesi makeup selesai dilaksanakan."
        : "Order dibatalkan oleh admin dan slot dilepaskan."),
  });

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath("/dashboard");

  return {
    ok: true,
    message: `Status ${order.trackingCode} diperbarui ke ${parsed.data.nextStatus}.`,
  };
}

const workingScheduleSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  isOpen: z.boolean(),
  openTime: z.string().regex(/^\d{2}:\d{2}$/),
  closeTime: z.string().regex(/^\d{2}:\d{2}$/),
});

export async function updateWorkingScheduleAction(
  input: z.infer<typeof workingScheduleSchema>,
): Promise<AdminActionResult> {
  const admin = await assertAdmin();
  const parsed = workingScheduleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Format jam operasional tidak valid (HH:MM)." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ok: false, message: "Konfigurasi Supabase secret key belum siap." };
  }

  const { error } = await supabase.from("WorkingSchedule").upsert({
    dayOfWeek: parsed.data.dayOfWeek,
    isOpen: parsed.data.isOpen,
    openTime: parsed.data.openTime,
    closeTime: parsed.data.closeTime,
    updatedById: admin.user.id,
    updatedAt: new Date().toISOString(),
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/schedule");
  return { ok: true, message: "Jam operasional diperbarui." };
}

const blockedWindowSchema = z.object({
  startAt: z.string().min(1),
  endAt: z.string().min(1),
  reason: z.string().trim().min(2).max(200),
});

export async function createBlockedWindowAction(
  input: z.infer<typeof blockedWindowSchema>,
): Promise<AdminActionResult> {
  const admin = await assertAdmin();
  const parsed = blockedWindowSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Isi waktu mulai, selesai, dan alasan blokir." };
  }

  const start = new Date(parsed.data.startAt);
  const end = new Date(parsed.data.endAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return { ok: false, message: "Waktu selesai harus lebih besar dari waktu mulai." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ok: false, message: "Konfigurasi Supabase secret key belum siap." };
  }

  const { error } = await supabase.from("BlockedWindow").insert({
    id: crypto.randomUUID(),
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    reason: parsed.data.reason,
    createdById: admin.user.id,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/schedule");
  return { ok: true, message: "Blokir jadwal berhasil ditambahkan." };
}

export async function deleteBlockedWindowAction(
  id: string,
): Promise<AdminActionResult> {
  await assertAdmin();
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ok: false, message: "Konfigurasi Supabase secret key belum siap." };
  }

  const { error } = await supabase.from("BlockedWindow").delete().eq("id", id);
  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/schedule");
  return { ok: true, message: "Blokir jadwal dihapus." };
}

const packageSchema = z.object({
  id: z.string().trim().optional(),
  slug: z.string().trim().min(2).max(80),
  nameId: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  category: z.enum(["REGULAR", "SPECIAL_OCCASION", "ADD_ON"]),
  descriptionId: z.string().trim().min(4).max(500),
  descriptionEn: z.string().trim().min(4).max(500),
  priceIdr: z.number().int().min(1000),
  durationMinutes: z.number().int().min(5).max(480),
  bufferMinutes: z.number().int().min(0).max(120),
  imageUrl: z.string().trim().min(1),
  sortOrder: z.number().int().min(0),
  isActive: z.boolean(),
});

export async function upsertPackageAction(
  input: z.infer<typeof packageSchema>,
): Promise<AdminActionResult> {
  await assertAdmin();
  const parsed = packageSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Data paket belum lengkap atau format salah." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ok: false, message: "Konfigurasi Supabase secret key belum siap." };
  }

  const d = parsed.data;
  const id = d.id && d.id.length > 0 ? d.id : `pkg-${d.slug}`;
  const { error } = await supabase.from("ServicePackage").upsert({
    id,
    slug: d.slug,
    nameId: d.nameId,
    nameEn: d.nameEn,
    category: d.category,
    descriptionId: d.descriptionId,
    descriptionEn: d.descriptionEn,
    priceIdr: d.priceIdr,
    durationMinutes: BOOKING_SLOT_MINUTES,
    bufferMinutes: 0,
    imageUrl: d.imageUrl,
    isAddOn: d.category === "ADD_ON",
    sortOrder: d.sortOrder,
    isActive: d.isActive,
    updatedAt: new Date().toISOString(),
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/packages");
  revalidatePath("/packages");
  revalidatePath("/");
  return { ok: true, message: "Paket layanan tersimpan." };
}

export async function togglePackageActiveAction(
  id: string,
  isActive: boolean,
): Promise<AdminActionResult> {
  await assertAdmin();
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ok: false, message: "Konfigurasi Supabase secret key belum siap." };
  }

  const { error } = await supabase
    .from("ServicePackage")
    .update({ isActive, updatedAt: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/packages");
  revalidatePath("/packages");
  return { ok: true, message: "Status paket diperbarui." };
}

const lookbookSchema = z.object({
  id: z.string().trim().optional(),
  slug: z.string().trim().min(2).max(80),
  titleId: z.string().trim().min(2).max(120),
  titleEn: z.string().trim().min(2).max(120),
  styleTag: z.enum(["REGULAR", "SPECIAL_OCCASION", "ADD_ON"]),
  summaryId: z.string().trim().min(4).max(400),
  summaryEn: z.string().trim().min(4).max(400),
  imageUrl: z.string().trim().min(1),
  packageId: z.string().trim().min(1),
  sortOrder: z.number().int().min(0),
  isPublished: z.boolean(),
});

export async function upsertLookbookAction(
  input: z.infer<typeof lookbookSchema>,
): Promise<AdminActionResult> {
  await assertAdmin();
  const parsed = lookbookSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Data lookbook belum lengkap atau format salah." };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ok: false, message: "Konfigurasi Supabase secret key belum siap." };
  }

  const d = parsed.data;
  const id = d.id && d.id.length > 0 ? d.id : `look-${d.slug}`;
  const { error } = await supabase.from("LookbookItem").upsert({
    id,
    slug: d.slug,
    titleId: d.titleId,
    titleEn: d.titleEn,
    styleTag: d.styleTag,
    summaryId: d.summaryId,
    summaryEn: d.summaryEn,
    imageUrl: d.imageUrl,
    packageId: d.packageId,
    sortOrder: d.sortOrder,
    isPublished: d.isPublished,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/lookbook");
  revalidatePath("/lookbook");
  revalidatePath("/");
  return { ok: true, message: "Item lookbook tersimpan." };
}

export async function toggleLookbookPublishedAction(
  id: string,
  isPublished: boolean,
): Promise<AdminActionResult> {
  await assertAdmin();
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ok: false, message: "Konfigurasi Supabase secret key belum siap." };
  }

  const { error } = await supabase
    .from("LookbookItem")
    .update({ isPublished })
    .eq("id", id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin/lookbook");
  revalidatePath("/lookbook");
  return { ok: true, message: "Status publikasi lookbook diperbarui." };
}
