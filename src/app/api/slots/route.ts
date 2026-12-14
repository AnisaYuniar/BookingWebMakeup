import { NextResponse } from "next/server";
import { z } from "zod";
import { getAvailableSlotsForDate } from "@/lib/booking/slot-engine";

const querySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  duration: z.coerce.number().int().min(10).max(600),
  people: z.coerce.number().int().min(1).max(5).default(1),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    date: searchParams.get("date"),
    duration: searchParams.get("duration") ?? 120,
    people: searchParams.get("people") ?? 1,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid date, duration, or people query" },
      { status: 400 },
    );
  }

  try {
    const result = await getAvailableSlotsForDate(
      parsed.data.date, parsed.data.duration, parsed.data.people,
    );
    return NextResponse.json({ date: parsed.data.date, duration: parsed.data.duration, ...result }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Availability is temporarily unavailable" }, {
      status: 503, headers: { "Cache-Control": "no-store" },
    });
  }
}
