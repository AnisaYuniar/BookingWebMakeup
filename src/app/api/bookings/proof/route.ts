import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024;

const schema = z.object({
  code: z.string().trim().min(4),
  bankSenderName: z.string().trim().min(2).max(120),
  referenceNumber: z.string().trim().max(80).optional(),
  token: z.string().trim().optional(),
  email: z.string().trim().email().optional(),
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
    email: formData.get("email") || undefined,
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
      "id, trackingCode, userId, customerEmail, accessTokenHash, status, paymentMethodId",
    )
    .eq("trackingCode", code)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: "Tiket tidak ditemukan." }, { status: 404 });
  }

  const ctx = await getAuthContext();
  const tokenHash = parsed.data.token
    ? crypto.createHash("sha256").update(parsed.data.token).digest("hex")
    : null;
  const emailMatches =
    parsed.data.email &&
    parsed.data.email.toLowerCase() === order.customerEmail.toLowerCase();
  const isAuthorized =
    ctx?.role === "ADMIN" ||
    (ctx && order.userId === ctx.user.id) ||
    (tokenHash && tokenHash === order.accessTokenHash) ||
    Boolean(emailMatches);

  if (!isAuthorized) {
    return NextResponse.json(
      {
        error:
          "Masukkan email pemesan yang sesuai atau login untuk mengunggah bukti transfer.",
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
  await supabase.from("PaymentProof").insert({
    id: crypto.randomUUID(),
    orderId: order.id,
    paymentMethodId: order.paymentMethodId,
    storagePath,
    bankSenderName: parsed.data.bankSenderName,
    referenceNumber: parsed.data.referenceNumber ?? null,
    reviewStatus: "PENDING",
    uploadedAt: now,
  });

  await supabase
    .from("Order")
    .update({ status: "WAITING_VERIFICATION", updatedAt: now })
    .eq("id", order.id);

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
