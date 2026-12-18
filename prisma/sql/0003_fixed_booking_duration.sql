-- Align package metadata with the fixed two-hour service window.
-- Existing Order and SlotHold rows are intentionally left unchanged.
ALTER TABLE "public"."ServicePackage"
  ALTER COLUMN "bufferMinutes" SET DEFAULT 0;

UPDATE "public"."ServicePackage"
SET "durationMinutes" = 120,
    "bufferMinutes" = 0,
    "updatedAt" = NOW()
WHERE "durationMinutes" <> 120 OR "bufferMinutes" <> 0;
