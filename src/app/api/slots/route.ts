import { NextResponse } from "next/server";
import { z } from "zod";
import { getAvailableSlotsForDate } from "@/lib/booking/slot-engine";

const querySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  duration: z.coerce.number().int().min(10).max(600),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    date: searchParams.get("date"),
    duration: searchParams.get("duration") ?? 90,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid date or duration query" },
      { status: 400 },
    );
  }

  const result = await getAvailableSlotsForDate(
    parsed.data.date,
    parsed.data.duration,
  );

  return NextResponse.json({
    date: parsed.data.date,
    duration: parsed.data.duration,
    ...result,
  });
}
