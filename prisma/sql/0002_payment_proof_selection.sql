-- Keep the method, installment choice, and amount with each uploaded proof.
-- Nullable columns preserve payment proofs created before this booking flow.
ALTER TABLE "public"."PaymentProof"
  ADD COLUMN IF NOT EXISTS "paymentMethodCode" TEXT,
  ADD COLUMN IF NOT EXISTS "paymentScheme" TEXT,
  ADD COLUMN IF NOT EXISTS "amountIdr" INTEGER;

ALTER TABLE "public"."PaymentProof"
  DROP CONSTRAINT IF EXISTS "PaymentProof_paymentScheme_check";
ALTER TABLE "public"."PaymentProof"
  ADD CONSTRAINT "PaymentProof_paymentScheme_check"
  CHECK ("paymentScheme" IS NULL OR "paymentScheme" IN ('DP_50', 'FULL'));
