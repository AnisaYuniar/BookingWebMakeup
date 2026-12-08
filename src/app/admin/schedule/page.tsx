import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  AdminScheduleClient,
  type BlockedWindowRow,
  type WorkingScheduleRow,
} from "@/components/admin/AdminScheduleClient";

export const dynamic = "force-dynamic";

export default async function AdminSchedulePage() {
  const supabase = getSupabaseAdmin();
  let schedules: WorkingScheduleRow[] = [];
  let blockedWindows: BlockedWindowRow[] = [];

  if (supabase) {
    const [{ data: sched }, { data: blocked }] = await Promise.all([
      supabase
        .from("WorkingSchedule")
        .select("dayOfWeek, isOpen, openTime, closeTime")
        .order("dayOfWeek", { ascending: true }),
      supabase
        .from("BlockedWindow")
        .select("id, startAt, endAt, reason")
        .order("startAt", { ascending: true }),
    ]);

    schedules = (sched ?? []) as WorkingScheduleRow[];
    blockedWindows = (blocked ?? []) as BlockedWindowRow[];
  }

  return (
    <AdminScheduleClient
      schedules={schedules}
      blockedWindows={blockedWindows}
    />
  );
}
