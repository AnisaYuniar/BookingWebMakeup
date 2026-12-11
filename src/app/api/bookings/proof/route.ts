import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { encodeSkinNotesWithPayment, parsePaymentMeta } from "@/lib/booking/payment-scheme";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024;

const schema = z.object({
  code: z.string().trim().min(4),
  bankSenderName: z.string().trim().min(2).max(120),
  referenceNumber: z.string().trim().max(80).optional(),
  token: z.string().trim().optional(),
  paymentMethodCode: z.string().trim().optional(),
  paymentScheme: z.enum(["DP_50", "FULL"]).optional(),
});

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const parsed = schema.safeParse({
    code: formData.get("code"),
    bankSenderName: formData.get("bankSenderName"),
    referenceNumber: formData.get("referenceNumber") || undefined,
    token: formData.get("token") || undefined,
    paymentMethodCode: formData.get("paymentMethodCode") || undefined,
    paymentScheme: formData.get("paymentScheme") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Lengkapi kode tiket dan nama pengirim rekening." },
      { status: 400 },
    );
  }

  const file = formData.get("proofFile");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Pilih foto bukti transfer terlebih dahulu." },
      { status: 400 },
    );
  }
  if (!ALLOWED_MIME.has(file.type) || file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Bukti transfer harus JPG/PNG/WEBP dan maksimal 5 MB." },
      { status: 400 },
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "Server Supabase belum dikonfigurasi." },
      { status: 500 },
    );
  }

  const code = parsed.data.code.toUpperCase();
  const { data: order } = await supabase
    .from("Order")
    .select(
      "id, trackingCode, userId, customerEmail, accessTokenHash, status, paymentMethodId, expiresAt, totalAmountIdr, skinNotes",
    )
    .eq("trackingCode", code)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: "Tiket tidak ditemukan." }, { status: 404 });
  }

  const ctx = await getAuthContext().catch(() => null);
  const tokenHash = parsed.data.token
    ? crypto.createHash("sha256").update(parsed.data.token).digest("hex")
    : null;
  const isAuthorized =
    Boolean(ctx && order.userId === ctx.user.id) ||
    Boolean(order.userId === null && tokenHash && tokenHash === order.accessTokenHash);

  if (!isAuthorized) {
    return NextResponse.json(
      {
        error: "Gunakan tautan rahasia tiket atau masuk dengan akun pemesan untuk mengunggah bukti.",
      },
      { status: 403 },
    );
  }

  if (order.status !== "PENDING_PAYMENT" && order.status !== "PAYMENT_REJECTED") {
    return NextResponse.json(
      {
        error:
          "Bukti transfer hanya dapat diunggah saat menunggu pembayaran atau ditolak.",
      },
      { status: 400 },
    );
  }
  if (new Date(order.expiresAt).getTime() <= Date.now()) {
    return NextResponse.json({ error: "Masa tahan slot berakhir. Silakan pilih jadwal baru." }, { status: 409 });
  }
  const { data: slotHold } = await supabase.from("SlotHold")
    .select("lockState, expiresAt")
    .eq("orderId", order.id)
    .maybeSingle();
  if (slotHold?.lockState !== "HELD" || new Date(slotHold.expiresAt).getTime() <= Date.now()) {
    return NextResponse.json({ error: "Masa tahan slot berakhir. Silakan pilih jadwal baru." }, { status: 409 });
  }

  let paymentMethodId = order.paymentMethodId;
  let paymentMethodCode = parsed.data.paymentMethodCode ?? "QRIS_STUDIO";
  if (parsed.data.paymentMethodCode) {
    const { data: method } = await supabase.from("PaymentMethod")
      .select("id").eq("code", parsed.data.paymentMethodCode).eq("isActive", true).maybeSingle();
    if (!method && parsed.data.paymentMethodCode !== "QRIS_STUDIO") {
      return NextResponse.json({ error: "Metode pembayaran tidak tersedia." }, { status: 400 });
    }
    paymentMethodId = method?.id ?? null;
  } else if (paymentMethodId) {
    const { data: previousMethod } = await supabase.from("PaymentMethod")
      .select("code").eq("id", paymentMethodId).maybeSingle();
    paymentMethodCode = previousMethod?.code ?? "QRIS_STUDIO";
  }
  const previousPayment = parsePaymentMeta(order.skinNotes, order.totalAmountIdr);
  const paymentScheme = parsed.data.paymentScheme ?? previousPayment.paymentScheme;
  const paymentNotes = encodeSkinNotesWithPayment(paymentScheme, order.totalAmountIdr, previousPayment.cleanSkinNotes);

  const ext =
    file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const storagePath = `${order.id}/${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadErr } = await supabase.storage
    .from("payment-proofs")
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json(
      { error: `Gagal mengunggah file: ${uploadErr.message}` },
      { status: 500 },
    );
  }

  const now = new Date().toISOString();
  const proofId = crypto.randomUUID();
  const baseProofPayload = {
    id: proofId,
    orderId: order.id,
    paymentMethodId,
    storagePath,
    bankSenderName: parsed.data.bankSenderName,
    referenceNumber: parsed.data.referenceNumber ?? null,
    reviewStatus: "PENDING",
    uploadedAt: now,
  };

  const { error: proofError } = await supabase.from("PaymentProof").insert({
    ...baseProofPayload,
    paymentMethodCode,
    paymentScheme,
    amountIdr:
      paymentScheme === "DP_50"
        ? Math.ceil(order.totalAmountIdr / 2)
        : order.totalAmountIdr,
  });

  if (proofError) {
    await supabase.storage.from("payment-proofs").remove([storagePath]);
    return NextResponse.json(
      { error: "Gagal menyimpan bukti pembayaran. Silakan coba lagi." },
      { status: 500 },
    );
  }

  const { data: updatedOrder, error: updateError } = await supabase.from("Order")
    .update({ paymentMethodId, skinNotes: paymentNotes, status: "WAITING_VERIFICATION", updatedAt: now })
    .eq("id", order.id)
    .in("status", ["PENDING_PAYMENT", "PAYMENT_REJECTED"])
    .gt("expiresAt", now)
    .select("id")
    .maybeSingle();
  if (updateError || !updatedOrder) {
    await supabase.from("PaymentProof").delete().eq("id", proofId);
    await supabase.storage.from("payment-proofs").remove([storagePath]);
    return NextResponse.json({ error: "Slot tidak lagi tersedia untuk pembayaran." }, { status: 409 });
  }

  await supabase.from("OrderStatusHistory").insert({
    id: crypto.randomUUID(),
    orderId: order.id,
    changedById: ctx?.user.id ?? null,
    fromStatus: order.status,
    toStatus: "WAITING_VERIFICATION",
    note: `Bukti transfer diunggah atas nama ${parsed.data.bankSenderName}.`,
  });

  revalidatePath("/dashboard");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");

  return NextResponse.json({
    ok: true,
    status: "WAITING_VERIFICATION",
    message: `Bukti transfer untuk ${order.trackingCode} diterima dan menunggu verifikasi admin.`,
  });
}
