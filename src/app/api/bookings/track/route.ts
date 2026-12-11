import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { buildBookingTicket, findTicketOrder } from "@/lib/booking/ticket-reader";

const privateLookupSchema = z.object({ code: z.string().trim().min(4), token: z.string().trim().optional() });
const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code")?.trim().toUpperCase();
  if (!code) return NextResponse.json({ error: "Ticket code is required" }, { status: 400, headers: noStore });
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Layanan tiket tidak tersedia." }, { status: 503, headers: noStore });
  try {
    const order = await findTicketOrder(supabase, code);
    if (!order) return NextResponse.json({ error: "Tiket tidak ditemukan." }, { status: 404, headers: noStore });
    return NextResponse.json({ summary: {
      code: order.trackingCode,
      status: order.status,
    } }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "Gagal memuat tiket. Silakan coba lagi." }, { status: 503, headers: noStore });
  }
}

export async function POST(request: Request) {
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Invalid payload" }, { status: 400, headers: noStore }); }
  const parsed = privateLookupSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Kode tiket tidak valid." }, { status: 400, headers: noStore });
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Layanan tiket tidak tersedia." }, { status: 503, headers: noStore });
  try {
    const order = await findTicketOrder(supabase, parsed.data.code);
    if (!order) return NextResponse.json({ error: "Tiket tidak ditemukan." }, { status: 404, headers: noStore });
    const tokenHash = parsed.data.token ? crypto.createHash("sha256").update(parsed.data.token).digest("hex") : null;
    const tokenMatches = Boolean(order.userId === null && tokenHash && tokenHash === order.accessTokenHash);
    if (!tokenMatches) {
      const ctx = await getAuthContext();
      if (!ctx || order.userId !== ctx.user.id) {
        return NextResponse.json({ error: "Akses tiket tidak valid." }, { status: 403, headers: noStore });
      }
    }
    return NextResponse.json({ ticket: await buildBookingTicket(supabase, order) }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "Gagal memuat tiket. Silakan coba lagi." }, { status: 503, headers: noStore });
  }
}
