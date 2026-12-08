"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const uploadProofSchema = z.object({
  orderId: z.string().trim().min(1),
  bankSenderName: z.string().trim().min(2).max(120),
  referenceNumber: z.string().trim().max(80).optional(),
});

export type ActionResult = {
  ok: boolean;
  message?: string;
};

export async function submitPaymentProofAction(
  formData: FormData,
): Promise<ActionResult> {
  const ctx = await getAuthContext();
  if (!ctx) {
    return { ok: false, message: "Sesi login berakhir. Silakan masuk ulang." };
  }

  const parsed = uploadProofSchema.safeParse({
    orderId: formData.get("orderId"),
    bankSenderName: formData.get("bankSenderName"),
    referenceNumber: formData.get("referenceNumber") || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Nama pengirim minimal 2 karakter dan data order harus valid.",
    };
  }

  const file = formData.get("proofFile");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Pilih file gambar bukti transfer terlebih dahulu." };
  }
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return { ok: false, message: "Format bukti transfer harus JPG, PNG, atau WEBP." };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, message: "Ukuran file maksimal 5 MB." };
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return { ok: false, message: "Konfigurasi server Supabase belum lengkap." };
  }

  const { data: order, error: orderError } = await supabaseAdmin
    .from("Order")
    .select("id, userId, status, trackingCode, paymentMethodId")
    .eq("id", parsed.data.orderId)
    .maybeSingle();

  if (orderError || !order) {
    return { ok: false, message: "Order tidak ditemukan." };
  }

  if (order.userId !== ctx.user.id && ctx.role !== "ADMIN") {
    return { ok: false, message: "Anda tidak memiliki akses ke order ini." };
  }

  if (order.status !== "PENDING_PAYMENT" && order.status !== "PAYMENT_REJECTED") {
    return {
      ok: false,
      message: "Bukti transfer hanya dapat diunggah saat menunggu pembayaran atau ditolak.",
    };
  }

  const ext =
    file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const storagePath = `${order.id}/${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadErr } = await supabaseAdmin.storage
    .from("payment-proofs")
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    return { ok: false, message: `Gagal mengunggah file: ${uploadErr.message}` };
  }

  const now = new Date().toISOString();
  const { error: proofErr } = await supabaseAdmin.from("PaymentProof").insert({
    id: crypto.randomUUID(),
    orderId: order.id,
    paymentMethodId: order.paymentMethodId,
    storagePath,
    bankSenderName: parsed.data.bankSenderName,
    referenceNumber: parsed.data.referenceNumber ?? null,
    reviewStatus: "PENDING",
    uploadedAt: now,
  });

  if (proofErr) {
    return { ok: false, message: "Gagal menyimpan data bukti pembayaran." };
  }

  await supabaseAdmin
    .from("Order")
    .update({ status: "WAITING_VERIFICATION", updatedAt: now })
    .eq("id", order.id);

  await supabaseAdmin.from("OrderStatusHistory").insert({
    id: crypto.randomUUID(),
    orderId: order.id,
    changedById: ctx.user.id,
    fromStatus: order.status,
    toStatus: "WAITING_VERIFICATION",
    note: `Bukti transfer diunggah atas nama ${parsed.data.bankSenderName}.`,
  });

  revalidatePath("/dashboard");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");

  return {
    ok: true,
    message: `Bukti pembayaran untuk ${order.trackingCode} berhasil dikirim dan menunggu verifikasi admin.`,
  };
}
