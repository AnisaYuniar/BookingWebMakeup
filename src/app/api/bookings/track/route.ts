import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { servicePackages } from "@/data/packages";
import { type BookingStatus, type BookingTicket } from "@/lib/booking/tickets";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const patchSchema = z.object({
  code: z.string().trim().min(4),
  senderName: z.string().trim().min(2).optional(),
  note: z.string().trim().max(300).optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim().toUpperCase();

  if (!code) {
    return NextResponse.json({ error: "Ticket code is required" }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ ticket: null, fallback: "local" }, { status: 200 });
  }

  try {
    const { data: order, error } = await supabase
      .from("Order")
      .select(
        "id, trackingCode, customerName, customerEmail, customerPhone, serviceLocation, serviceAddress, slotStart, slotEnd, totalAmountIdr, skinNotes, status, createdAt",
      )
      .eq("trackingCode", code)
      .maybeSingle();

    if (error || !order) {
      return NextResponse.json({ ticket: null, fallback: "local" }, { status: 200 });
    }

    const [{ data: items }, { data: history }] = await Promise.all([
      supabase
        .from("OrderItem")
        .select("packageId, quantity, unitPriceIdr, unitDurationMinutes")
        .eq("orderId", order.id),
      supabase
        .from("OrderStatusHistory")
        .select("toStatus, note, createdAt")
        .eq("orderId", order.id)
        .order("createdAt", { ascending: true }),
    ]);

    const packageMap = new Map(servicePackages.map((pkg) => [pkg.id, pkg]));
    const slotStartDate = new Date(order.slotStart);
    const slotEndDate = new Date(order.slotEnd);

    const ticket: BookingTicket = {
      code: order.trackingCode,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
      serviceLocation: order.serviceLocation,
      serviceAddress: order.serviceAddress ?? undefined,
      eventDate: slotStartDate.toISOString().slice(0, 10),
      startTime: slotStartDate.toTimeString().slice(0, 5),
      totalDurationMinutes: Math.max(
        30,
        Math.round((slotEndDate.getTime() - slotStartDate.getTime()) / 60_000),
      ),
      totalAmountIdr: order.totalAmountIdr,
      paymentMethodCode: "BCA_VA",
      skinNotes: order.skinNotes ?? undefined,
      status: order.status as BookingStatus,
      persistence: "database",
      items: (items ?? []).map((item) => ({
        packageId: item.packageId,
        name: packageMap.get(item.packageId)?.nameId ?? item.packageId,
        quantity: item.quantity,
        unitPriceIdr: item.unitPriceIdr,
        unitDurationMinutes: item.unitDurationMinutes,
      })),
      timeline: (history ?? []).map((entry) => ({
        status: entry.toStatus as BookingStatus,
        note: entry.note ?? "",
        createdAt: entry.createdAt,
      })),
      createdAt: order.createdAt,
    };

    return NextResponse.json({ ticket }, { status: 200 });
  } catch {
    return NextResponse.json({ ticket: null, fallback: "local" }, { status: 200 });
  }
}

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid ticket code" }, { status: 400 });
  }

  const normalized = parsed.data.code.toUpperCase();
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ updated: true, persistence: "local" }, { status: 200 });
  }

  try {
    const { data: order } = await supabase
      .from("Order")
      .select("id, status, customerName")
      .eq("trackingCode", normalized)
      .maybeSingle();

    if (order) {
      const noteText =
        parsed.data.note ||
        `Konfirmasi transfer dikirim oleh ${parsed.data.senderName || order.customerName}.`;

      await supabase
        .from("Order")
        .update({ status: "WAITING_VERIFICATION", updatedAt: new Date().toISOString() })
        .eq("id", order.id);

      await supabase.from("PaymentProof").insert({
        id: crypto.randomUUID(),
        orderId: order.id,
        storagePath: `manual-confirmation/${normalized}`,
        bankSenderName: parsed.data.senderName || order.customerName,
        reviewStatus: "PENDING",
        adminNote: noteText,
      });

      await supabase.from("OrderStatusHistory").insert({
        id: crypto.randomUUID(),
        orderId: order.id,
        fromStatus: order.status,
        toStatus: "WAITING_VERIFICATION",
        note: noteText,
      });

      return NextResponse.json({ updated: true, persistence: "database" }, { status: 200 });
    }
  } catch {
    // Fallback cleanly when SQL tables are not yet initialized
  }

  return NextResponse.json({ updated: true, persistence: "local" }, { status: 200 });
}
