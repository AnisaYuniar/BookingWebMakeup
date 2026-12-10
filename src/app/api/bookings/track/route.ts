import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { servicePackages } from "@/data/packages";
import { type BookingStatus, type BookingTicket } from "@/lib/booking/tickets";
import { parsePaymentMeta } from "@/lib/booking/payment-scheme";
import { getAuthContext } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const patchSchema = z.object({
  code: z.string().trim().min(4),
  senderName: z.string().trim().min(2).optional(),
  note: z.string().trim().max(300).optional(),
});

function maskPhone(phone: string): string {
  if (phone.length <= 6) return "******";
  return `${phone.slice(0, 4)}****${phone.slice(-3)}`;
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  return `${local.slice(0, 2)}***@${domain}`;
}

function formatWibDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function formatWibTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim().toUpperCase();
  const token = searchParams.get("token")?.trim();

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
        "id, trackingCode, userId, paymentMethodId, accessTokenHash, customerName, customerEmail, customerPhone, serviceLocation, serviceAddress, slotStart, slotEnd, totalAmountIdr, skinNotes, status, createdAt",
      )
      .eq("trackingCode", code)
      .maybeSingle();

    if (error || !order) {
      return NextResponse.json({ ticket: null, fallback: "local" }, { status: 200 });
    }

    const ctx = await getAuthContext();
    const tokenHash = token
      ? crypto.createHash("sha256").update(token).digest("hex")
      : null;
    const canViewPrivate =
      ctx?.role === "ADMIN" ||
      (ctx && order.userId === ctx.user.id) ||
      (tokenHash !== null && tokenHash === order.accessTokenHash);

    const [{ data: items }, { data: history }, { data: dbPkgs }, { data: pmRow }] =
      await Promise.all([
        supabase
          .from("OrderItem")
          .select("packageId, quantity, unitPriceIdr, unitDurationMinutes")
          .eq("orderId", order.id),
        supabase
          .from("OrderStatusHistory")
          .select("toStatus, note, createdAt")
          .eq("orderId", order.id)
          .order("createdAt", { ascending: true }),
        supabase.from("ServicePackage").select("id, nameId"),
        order.paymentMethodId
          ? supabase
              .from("PaymentMethod")
              .select("code")
              .eq("id", order.paymentMethodId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

    const packageMap = new Map(
      (dbPkgs && dbPkgs.length > 0
        ? dbPkgs
        : servicePackages.map((pkg) => ({ id: pkg.id, nameId: pkg.nameId }))
      ).map((pkg) => [pkg.id, pkg.nameId]),
    );
    const slotStartDate = new Date(order.slotStart);
    const slotEndDate = new Date(order.slotEnd);
    const paymentMeta = parsePaymentMeta(order.skinNotes, order.totalAmountIdr);

    const ticket: BookingTicket = {
      code: order.trackingCode,
      customerName: order.customerName,
      customerEmail: canViewPrivate ? order.customerEmail : maskEmail(order.customerEmail),
      customerPhone: canViewPrivate ? order.customerPhone : maskPhone(order.customerPhone),
      serviceLocation: order.serviceLocation,
      serviceAddress: canViewPrivate ? (order.serviceAddress ?? undefined) : undefined,
      eventDate: formatWibDate(order.slotStart),
      startTime: formatWibTime(order.slotStart),
      totalDurationMinutes: Math.max(
        30,
        Math.round((slotEndDate.getTime() - slotStartDate.getTime()) / 60_000),
      ),
      totalAmountIdr: order.totalAmountIdr,
      paymentMethodCode: pmRow?.code ?? "QRIS_STUDIO",
      paymentScheme: paymentMeta.paymentScheme,
      payableNowIdr: paymentMeta.payableNowIdr,
      skinNotes: canViewPrivate ? (paymentMeta.cleanSkinNotes ?? undefined) : undefined,
      status: order.status as BookingStatus,
      persistence: "database",
      items: (items ?? []).map((item) => ({
        packageId: item.packageId,
        name: packageMap.get(item.packageId) ?? item.packageId,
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
