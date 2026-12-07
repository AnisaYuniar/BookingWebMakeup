-- PostgreSQL anti-double-booking exclusion constraint blueprint for Track B migration.
-- Apply alongside Prisma migrations on Supabase PostgreSQL.

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Prevent overlapping active holds (HELD or CONFIRMED) for single-artist Nicha schedule.
-- Run after creating the "SlotHold" table:
ALTER TABLE "SlotHold"
  DROP CONSTRAINT IF EXISTS "slot_hold_no_overlap";

ALTER TABLE "SlotHold"
  ADD CONSTRAINT "slot_hold_no_overlap"
  EXCLUDE USING gist (
    tstzrange("startAt", "endAt", '[)') WITH &&
  )
  WHERE ("lockState" IN ('HELD', 'CONFIRMED'));
