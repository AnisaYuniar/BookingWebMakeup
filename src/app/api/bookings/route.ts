import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { servicePackages } from "@/data/packages";
import {
  countMainServicePeople,
  summarizeCart,
  validateCartRules,
} from "@/lib/cart/cart-logic";
import {
  generateTicketCode,
  type BookingTicket,
  type TicketLineItem,
} from "@/lib/booking/tickets";
import {
  computeEffectiveBlockMinutes,
  expireStaleHolds,
  getAvailableSlotsForDate,
  HOME_SERVICE_TRAVEL_BUFFER,
  isDateWithinBookingWindow,
} from "@/lib/booking/slot-engine";
import { calculatePayableNow, encodeSkinNotesWithPayment } from "@/lib/booking/payment-scheme";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/auth/session";

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_REFERENCE_FILES = 3;

const createBookingSchema = z.object({
  customerName: z.string().trim().min(2),
  customerEmail: z.string().trim().email(),
  customerPhone: z.string().trim().min(6),
  serviceLocation: z.enum(["STUDIO", "HOME_SERVICE"]),
  serviceAddress: z.string().trim().optional(),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  paymentMethodCode: z.string().trim().optional(),
  paymentScheme: z.enum(["DP_50", "FULL"]).optional(),
  skinNotes: z.string().trim().max(500).optional(),
  locale: z.enum(["id", "en"]).default("id"),
  items: z
    .array(
      z.object({
        packageId: z.string().min(1),
        quantity: z.number().int().min(1).max(5),
      }),
    )
    .min(1),
});

export async function POST(request: Request) {
  let rawPayload: unknown;
  const referenceFiles: File[] = [];
  const contentType = request.headers.get("content-type") ?? "";

  try {
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const payloadRaw = formData.get("payload");
      if (typeof payloadRaw !== "string") {
        return NextResponse.json({ error: "Missing booking payload" }, { status: 400 });
      }
      rawPayload = JSON.parse(payloadRaw);
      for (const entry of formData.getAll("refFiles")) {
        if (entry instanceof File && entry.size > 0) {
          referenceFiles.push(entry);
        }
      }
    } else {
      rawPayload = await request.json();
    }
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  if (referenceFiles.length > MAX_REFERENCE_FILES) {
    return NextResponse.json(
      { error: "Maksimal 3 foto referensi diperbolehkan." },
      { status: 400 },
    );
  }
  for (const file of referenceFiles) {
    if (!ALLOWED_IMAGE_MIME.has(file.type) || file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Foto referensi harus JPG/PNG/WEBP dan maksimal 5 MB." },
        { status: 400 },
      );
    }
  }

  const parsed = createBookingSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Incomplete booking details", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  if (data.serviceLocation === "HOME_SERVICE" && !data.serviceAddress?.trim()) {
    return NextResponse.json(
      { error: "Alamat lengkap wajib diisi untuk Home Service." },
      { status: 400 },
    );
  }

  if (!isDateWithinBookingWindow(data.eventDate)) {
    return NextResponse.json(
      {
        error:
          data.locale === "id"
            ? "Booking minimal H-1 (besok) dan maksimal 1 bulan ke depan."
            : "Booking is available from tomorrow (H-1) up to 1 month ahead.",
      },
      { status: 400 },
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: "Layanan reservasi sedang tidak tersedia. Silakan coba lagi." }, { status: 503 });
  }
  let authContext;
  try {
    authContext = await getAuthContext();
  } catch {
    return NextResponse.json({ error: "Layanan akun sedang tidak tersedia. Silakan coba lagi." }, { status: 503 });
  }
  const bookingAccount = authContext?.role === "CLIENT" ? authContext : null;
  let catalog = servicePackages.map((pkg) => ({
    id: pkg.id,
    slug: pkg.slug,
    nameId: pkg.nameId,
    nameEn: pkg.nameEn,
    priceIdr: pkg.priceIdr,
    durationMinutes: pkg.durationMinutes,
    bufferMinutes: pkg.bufferMinutes,
    isAddOn: Boolean(pkg.isAddOn),
  }));

  if (supabase) {
    const { data: dbPackages } = await supabase
      .from("ServicePackage")
      .select(
        "id, slug, nameId, nameEn, priceIdr, durationMinutes, bufferMinutes, isAddOn",
      )
      .eq("isActive", true);
    if (dbPackages && dbPackages.length > 0) {
      catalog = dbPackages;
    }
  }

  const cartCheck = validateCartRules(data.items, catalog);
  if (!cartCheck.ok) {
    return NextResponse.json(
      { error: data.locale === "id" ? cartCheck.messageId : cartCheck.messageEn },
      { status: 400 },
    );
  }

  const packageMap = new Map(catalog.map((pkg) => [pkg.id, pkg]));
  const summary = summarizeCart(data.items, catalog);
  const requestedPeople = Math.max(1, countMainServicePeople(data.items, catalog));

  if (summary.itemCount === 0 || summary.totalPriceIdr <= 0) {
    return NextResponse.json({ error: "No valid packages selected" }, { status: 400 });
  }

  const lineItems: TicketLineItem[] = data.items
    .map((entry) => {
      const pkg = packageMap.get(entry.packageId);
      if (!pkg) return null;
      return {
        packageId: pkg.id,
        name: data.locale === "id" ? pkg.nameId : pkg.nameEn,
        quantity: entry.quantity,
        unitPriceIdr: pkg.priceIdr,
        unitDurationMinutes: pkg.durationMinutes,
      };
    })
    .filter((item): item is TicketLineItem => Boolean(item));

  const travelBuffer =
    data.serviceLocation === "HOME_SERVICE" ? HOME_SERVICE_TRAVEL_BUFFER : 0;
  const totalBlocked = computeEffectiveBlockMinutes(
    summary.totalDurationMinutes,
    data.serviceLocation,
  );
  const slotStart = new Date(`${data.eventDate}T${data.startTime}:00+07:00`);
  const slotEnd = new Date(slotStart.getTime() + totalBlocked * 60_000);
  const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const code = generateTicketCode();
  const createdAt = new Date().toISOString();
  const accessToken = crypto.randomBytes(24).toString("hex");
  const accessTokenHash = crypto
    .createHash("sha256")
    .update(accessToken)
    .digest("hex");

  const payableNowIdr = data.paymentScheme
    ? calculatePayableNow(summary.totalPriceIdr, data.paymentScheme)
    : undefined;
  const encodedNotes = data.paymentScheme
    ? encodeSkinNotesWithPayment(data.paymentScheme, summary.totalPriceIdr, data.skinNotes)
    : data.skinNotes || null;

  let initialNote = data.locale === "id"
    ? "Jadwal dibuat dan slot ditahan selama dua jam. Menunggu pembayaran."
    : "Schedule created with a two-hour slot hold. Awaiting payment.";
  if (data.paymentScheme && payableNowIdr !== undefined) {
    const schemeLabel = data.paymentScheme === "DP_50" ? "DP 50%" : "Bayar Full 100%";
    initialNote = data.locale === "id"
      ? `Jadwal dibuat (${schemeLabel}, tagihan awal Rp ${payableNowIdr.toLocaleString("id-ID")}). Menunggu pembayaran.`
      : `Schedule created (${schemeLabel}, payable now IDR ${payableNowIdr.toLocaleString("en-US")}). Awaiting payment.`;
  }

  const ticket: BookingTicket = {
    code,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    customerPhone: data.customerPhone,
    serviceLocation: data.serviceLocation,
    serviceAddress: data.serviceAddress || undefined,
    eventDate: data.eventDate,
    startTime: data.startTime,
    totalDurationMinutes: totalBlocked,
    totalAmountIdr: summary.totalPriceIdr,
    paymentMethodCode: data.paymentMethodCode ?? "QRIS_STUDIO",
    paymentScheme: data.paymentScheme,
    payableNowIdr,
    skinNotes: data.skinNotes || undefined,
    status: "PENDING_PAYMENT",
    persistence: "local",
    items: lineItems,
    timeline: [
      {
        status: "PENDING_PAYMENT",
        note: initialNote,
        createdAt,
      },
    ],
    createdAt,
    expiresAt: expiresAt.toISOString(),
  };

  try {
    await expireStaleHolds();

    const availability = await getAvailableSlotsForDate(
      data.eventDate,
      totalBlocked,
      requestedPeople,
    );
    if (availability.reason === "FULL_BOOKED") {
      return NextResponse.json(
        {
          error:
            data.locale === "id"
              ? `Kuota harian maksimal 5 orang sudah penuh (tersisa ${availability.remainingQuota} orang). Pilih tanggal lain.`
              : `Daily capacity of 5 people is full (${availability.remainingQuota} remaining). Choose another date.`,
        },
        { status: 409 },
      );
    }
    if (!availability.isOpen || !availability.slots.includes(data.startTime)) {
      return NextResponse.json(
        {
          error:
            data.locale === "id"
              ? "Slot waktu tersebut sudah tidak tersedia atau di luar jam operasional."
              : "That time slot is unavailable or outside studio hours.",
        },
        { status: 409 },
      );
    }

    const { data: pmRow } = data.paymentMethodCode
      ? await supabase.from("PaymentMethod").select("id")
        .eq("code", data.paymentMethodCode).maybeSingle()
      : { data: null };

    const orderId = crypto.randomUUID();
    const { error: orderErr } = await supabase.from("Order").insert({
      id: orderId,
      trackingCode: code,
      accessTokenHash,
      userId: bookingAccount?.user.id ?? null,
      paymentMethodId: pmRow?.id ?? null,
      locale: data.locale,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      customerPhone: data.customerPhone,
      serviceLocation: data.serviceLocation,
      serviceAddress: data.serviceAddress ?? null,
      travelBufferMinutes: travelBuffer,
      slotStart: slotStart.toISOString(),
      slotEnd: slotEnd.toISOString(),
      totalAmountIdr: summary.totalPriceIdr,
      skinNotes: encodedNotes,
      status: "PENDING_PAYMENT",
      expiresAt: expiresAt.toISOString(),
    });

    if (orderErr) {
      return NextResponse.json(
        { error: "Gagal menyimpan reservasi ke database." },
        { status: 500 },
      );
    }

    const { error: itemsError } = await supabase.from("OrderItem").insert(
      lineItems.map((item) => ({
        id: crypto.randomUUID(),
        orderId,
        packageId: item.packageId,
        quantity: item.quantity,
        unitPriceIdr: item.unitPriceIdr,
        unitDurationMinutes: item.unitDurationMinutes,
      })),
    );
    if (itemsError) {
      await supabase.from("Order").delete().eq("id", orderId);
      return NextResponse.json({ error: "Gagal menyimpan paket reservasi." }, { status: 500 });
    }

    const { error: holdErr } = await supabase.from("SlotHold").insert({
      id: crypto.randomUUID(),
      orderId,
      startAt: slotStart.toISOString(),
      endAt: slotEnd.toISOString(),
      lockState: "HELD",
      expiresAt: expiresAt.toISOString(),
    });

    if (holdErr) {
      await supabase.from("Order").delete().eq("id", orderId);
      return NextResponse.json(
        {
          error:
            holdErr.code === "23P01" && data.locale === "id"
              ? "Jam tersebut sudah terisi oleh jadwal lain. Pilih jam berbeda."
              : holdErr.code === "23P01"
                ? "That time slot overlaps an active reservation. Choose another hour."
                : "Gagal menahan slot. Silakan coba lagi.",
        },
        { status: holdErr.code === "23P01" ? 409 : 500 },
      );
    }

    if (referenceFiles.length > 0) {
      for (let idx = 0; idx < referenceFiles.length; idx += 1) {
        const file = referenceFiles[idx];
        const ext =
          file.type === "image/png"
            ? "png"
            : file.type === "image/webp"
              ? "webp"
              : "jpg";
        const storagePath = `${orderId}/${crypto.randomUUID()}.${ext}`;
        const buffer = Buffer.from(await file.arrayBuffer());
        const { error: upErr } = await supabase.storage
          .from("booking-references")
          .upload(storagePath, buffer, {
            contentType: file.type,
            upsert: false,
          });
        if (!upErr) {
          await supabase.from("ReferenceImage").insert({
            id: crypto.randomUUID(),
            orderId,
            storagePath,
            sortOrder: idx + 1,
          });
        }
      }
    }

    await supabase.from("OrderStatusHistory").insert({
      id: crypto.randomUUID(),
      orderId,
      changedById: bookingAccount?.user.id ?? null,
      fromStatus: null,
      toStatus: "PENDING_PAYMENT",
      note: initialNote,
    });

    ticket.persistence = "database";
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses reservasi." },
      { status: 500 },
    );
  }

  const checkout = bookingAccount
    ? { mode: "ACCOUNT" as const, href: `/dashboard/payment/${encodeURIComponent(code)}` }
    : { mode: "GUEST" as const, href: `/guest/payment/${encodeURIComponent(code)}?token=${encodeURIComponent(accessToken)}` };
  return NextResponse.json({ ticket, checkout, ...(bookingAccount ? {} : { accessToken }) }, { status: 201 });
}
