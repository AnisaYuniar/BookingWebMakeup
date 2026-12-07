import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { servicePackages } from "@/data/packages";
import { summarizeCart } from "@/lib/cart/cart-logic";
import {
  generateTicketCode,
  type BookingTicket,
  type TicketLineItem,
} from "@/lib/booking/tickets";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const createBookingSchema = z.object({
  customerName: z.string().trim().min(2),
  customerEmail: z.string().trim().email(),
  customerPhone: z.string().trim().min(6),
  serviceLocation: z.enum(["STUDIO", "HOME_SERVICE"]),
  serviceAddress: z.string().trim().optional(),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  paymentMethodCode: z.string().trim().default("BCA_VA"),
  skinNotes: z.string().trim().max(500).optional(),
  userId: z.string().uuid().optional().nullable(),
  locale: z.enum(["id", "en"]).default("id"),
  items: z
    .array(
      z.object({
        packageId: z.string().min(1),
        quantity: z.number().int().min(1).max(10),
      }),
    )
    .min(1),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Incomplete booking details", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const packageMap = new Map(servicePackages.map((pkg) => [pkg.id, pkg]));
  const summary = summarizeCart(data.items, servicePackages);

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

  const travelBuffer = data.serviceLocation === "HOME_SERVICE" ? 30 : 0;
  const totalBlocked = summary.totalBlockedMinutes + travelBuffer;
  const slotStart = new Date(`${data.eventDate}T${data.startTime}:00+07:00`);
  const slotEnd = new Date(slotStart.getTime() + totalBlocked * 60_000);
  const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const code = generateTicketCode();
  const createdAt = new Date().toISOString();

  const initialNote =
    data.locale === "id"
      ? "Jadwal dibuat dan slot dikunci sementara. Menunggu transfer pembayaran."
      : "Schedule created and slot temporarily held. Awaiting payment transfer.";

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
    paymentMethodCode: data.paymentMethodCode,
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
  };

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ ticket }, { status: 201 });
  }

  try {
    const orderId = crypto.randomUUID();
    const accessTokenHash = crypto
      .createHash("sha256")
      .update(`${code}:${data.customerEmail}:${createdAt}`)
      .digest("hex");

    const { error: orderErr } = await supabase.from("Order").insert({
      id: orderId,
      trackingCode: code,
      accessTokenHash,
      userId: data.userId ?? null,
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
      skinNotes: data.skinNotes ?? null,
      status: "PENDING_PAYMENT",
      expiresAt: expiresAt.toISOString(),
    });

    if (!orderErr) {
      await supabase.from("OrderItem").insert(
        lineItems.map((item) => ({
          id: crypto.randomUUID(),
          orderId,
          packageId: item.packageId,
          quantity: item.quantity,
          unitPriceIdr: item.unitPriceIdr,
          unitDurationMinutes: item.unitDurationMinutes,
        })),
      );

      const { error: holdErr } = await supabase.from("SlotHold").insert({
        id: crypto.randomUUID(),
        orderId,
        startAt: slotStart.toISOString(),
        endAt: slotEnd.toISOString(),
        lockState: "HELD",
        expiresAt: expiresAt.toISOString(),
      });

      if (holdErr && holdErr.code === "23P01") {
        await supabase.from("Order").delete().eq("id", orderId);
        return NextResponse.json(
          {
            error:
              data.locale === "id"
                ? "Jam tersebut sudah terisi oleh jadwal lain. Pilih jam berbeda."
                : "That time slot overlaps an active reservation. Choose another hour.",
          },
          { status: 409 },
        );
      }

      await supabase.from("OrderStatusHistory").insert({
        id: crypto.randomUUID(),
        orderId,
        changedById: data.userId ?? null,
        fromStatus: null,
        toStatus: "PENDING_PAYMENT",
        note: initialNote,
      });

      ticket.persistence = "database";
    }
  } catch {
    // Graceful local-fallback persistence when SQL tables are not yet initialized
  }

  return NextResponse.json({ ticket }, { status: 201 });
}
