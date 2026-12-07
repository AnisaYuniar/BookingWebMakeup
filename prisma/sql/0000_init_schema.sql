-- Make Up by Nicha: Full 12-Table Relational PostgreSQL Initiation Script
-- Compatible with Supabase SQL Editor and Prisma Schema (prisma/schema.prisma).
-- Safe to re-run (idempotent enums, tables, triggers, constraints, RLS, and Pricelist seed).

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'UserRole') THEN
    CREATE TYPE "UserRole" AS ENUM ('CLIENT', 'ADMIN');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PackageCategory') THEN
    CREATE TYPE "PackageCategory" AS ENUM ('REGULAR', 'SPECIAL_OCCASION', 'ADD_ON');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ServiceLocation') THEN
    CREATE TYPE "ServiceLocation" AS ENUM ('STUDIO', 'HOME_SERVICE');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'OrderStatus') THEN
    CREATE TYPE "OrderStatus" AS ENUM (
      'PENDING_PAYMENT',
      'WAITING_VERIFICATION',
      'PAYMENT_REJECTED',
      'VERIFIED_PAID',
      'COMPLETED',
      'CANCELLED',
      'EXPIRED'
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SlotLockState') THEN
    CREATE TYPE "SlotLockState" AS ENUM ('HELD', 'CONFIRMED', 'RELEASED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ProofReviewStatus') THEN
    CREATE TYPE "ProofReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
  END IF;
END $$;

-- 1. User (mirrored automatically from Supabase auth.users via trigger)
CREATE TABLE IF NOT EXISTS "public"."User" (
  "id" UUID NOT NULL,
  "email" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "phone" TEXT,
  "role" "UserRole" NOT NULL DEFAULT 'CLIENT',
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "User_email_key" UNIQUE ("email")
);

-- 2. ServicePackage (matches official Pricelist.png)
CREATE TABLE IF NOT EXISTS "public"."ServicePackage" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "nameId" TEXT NOT NULL,
  "nameEn" TEXT NOT NULL,
  "category" "PackageCategory" NOT NULL,
  "descriptionId" TEXT NOT NULL,
  "descriptionEn" TEXT NOT NULL,
  "priceIdr" INTEGER NOT NULL,
  "durationMinutes" INTEGER NOT NULL,
  "bufferMinutes" INTEGER NOT NULL DEFAULT 20,
  "imageUrl" TEXT NOT NULL,
  "isAddOn" BOOLEAN NOT NULL DEFAULT FALSE,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ServicePackage_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ServicePackage_slug_key" UNIQUE ("slug")
);
CREATE INDEX IF NOT EXISTS "ServicePackage_category_isActive_sortOrder_idx"
  ON "public"."ServicePackage" ("category", "isActive", "sortOrder");

-- 3. LookbookItem -> ServicePackage
CREATE TABLE IF NOT EXISTS "public"."LookbookItem" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "titleId" TEXT NOT NULL,
  "titleEn" TEXT NOT NULL,
  "styleTag" "PackageCategory" NOT NULL,
  "summaryId" TEXT NOT NULL,
  "summaryEn" TEXT NOT NULL,
  "imageUrl" TEXT NOT NULL,
  "packageId" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isPublished" BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT "LookbookItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "LookbookItem_slug_key" UNIQUE ("slug"),
  CONSTRAINT "LookbookItem_packageId_fkey" FOREIGN KEY ("packageId")
    REFERENCES "public"."ServicePackage"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "LookbookItem_packageId_sortOrder_idx"
  ON "public"."LookbookItem" ("packageId", "sortOrder");

-- 4. PaymentMethod
CREATE TABLE IF NOT EXISTS "public"."PaymentMethod" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "nameId" TEXT NOT NULL,
  "nameEn" TEXT NOT NULL,
  "bankName" TEXT NOT NULL,
  "accountNumber" TEXT NOT NULL,
  "accountHolder" TEXT NOT NULL,
  "instructionsId" TEXT NOT NULL,
  "instructionsEn" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PaymentMethod_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PaymentMethod_code_key" UNIQUE ("code")
);

-- 5. Order -> User, PaymentMethod
CREATE TABLE IF NOT EXISTS "public"."Order" (
  "id" TEXT NOT NULL,
  "trackingCode" TEXT NOT NULL,
  "accessTokenHash" TEXT NOT NULL,
  "userId" UUID,
  "paymentMethodId" TEXT,
  "locale" TEXT NOT NULL DEFAULT 'id',
  "customerName" TEXT NOT NULL,
  "customerEmail" TEXT NOT NULL,
  "customerPhone" TEXT NOT NULL,
  "serviceLocation" "ServiceLocation" NOT NULL,
  "serviceAddress" TEXT,
  "travelBufferMinutes" INTEGER NOT NULL DEFAULT 0,
  "slotStart" TIMESTAMPTZ(3) NOT NULL,
  "slotEnd" TIMESTAMPTZ(3) NOT NULL,
  "totalAmountIdr" INTEGER NOT NULL,
  "skinNotes" TEXT,
  "status" "OrderStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Order_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Order_trackingCode_key" UNIQUE ("trackingCode"),
  CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId")
    REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Order_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId")
    REFERENCES "public"."PaymentMethod"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "Order_userId_idx" ON "public"."Order" ("userId");
CREATE INDEX IF NOT EXISTS "Order_paymentMethodId_idx" ON "public"."Order" ("paymentMethodId");
CREATE INDEX IF NOT EXISTS "Order_status_expiresAt_idx" ON "public"."Order" ("status", "expiresAt");
CREATE INDEX IF NOT EXISTS "Order_customerEmail_idx" ON "public"."Order" ("customerEmail");

-- 6. OrderItem -> Order, ServicePackage (M:N junction)
CREATE TABLE IF NOT EXISTS "public"."OrderItem" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "packageId" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "unitPriceIdr" INTEGER NOT NULL,
  "unitDurationMinutes" INTEGER NOT NULL,
  CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId")
    REFERENCES "public"."Order"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "OrderItem_packageId_fkey" FOREIGN KEY ("packageId")
    REFERENCES "public"."ServicePackage"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "OrderItem_orderId_idx" ON "public"."OrderItem" ("orderId");
CREATE INDEX IF NOT EXISTS "OrderItem_packageId_idx" ON "public"."OrderItem" ("packageId");

-- 7. SlotHold -> Order (1:1 + GIST Exclusion Constraint)
CREATE TABLE IF NOT EXISTS "public"."SlotHold" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "startAt" TIMESTAMPTZ(3) NOT NULL,
  "endAt" TIMESTAMPTZ(3) NOT NULL,
  "lockState" "SlotLockState" NOT NULL DEFAULT 'HELD',
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SlotHold_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SlotHold_orderId_key" UNIQUE ("orderId"),
  CONSTRAINT "SlotHold_orderId_fkey" FOREIGN KEY ("orderId")
    REFERENCES "public"."Order"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "SlotHold_lockState_startAt_endAt_idx"
  ON "public"."SlotHold" ("lockState", "startAt", "endAt");

ALTER TABLE "public"."SlotHold" DROP CONSTRAINT IF EXISTS "slot_hold_no_overlap";
ALTER TABLE "public"."SlotHold"
  ADD CONSTRAINT "slot_hold_no_overlap"
  EXCLUDE USING gist (tstzrange("startAt", "endAt", '[)') WITH &&)
  WHERE ("lockState" IN ('HELD', 'CONFIRMED'));

-- 8. PaymentProof -> Order, PaymentMethod, User (Reviewer)
CREATE TABLE IF NOT EXISTS "public"."PaymentProof" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "paymentMethodId" TEXT,
  "reviewedById" UUID,
  "storagePath" TEXT NOT NULL,
  "bankSenderName" TEXT NOT NULL,
  "referenceNumber" TEXT,
  "reviewStatus" "ProofReviewStatus" NOT NULL DEFAULT 'PENDING',
  "adminNote" TEXT,
  "uploadedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMPTZ(3),
  CONSTRAINT "PaymentProof_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PaymentProof_orderId_fkey" FOREIGN KEY ("orderId")
    REFERENCES "public"."Order"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PaymentProof_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId")
    REFERENCES "public"."PaymentMethod"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "PaymentProof_reviewedById_fkey" FOREIGN KEY ("reviewedById")
    REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "PaymentProof_orderId_idx" ON "public"."PaymentProof" ("orderId");
CREATE INDEX IF NOT EXISTS "PaymentProof_reviewStatus_idx" ON "public"."PaymentProof" ("reviewStatus");

-- 9. ReferenceImage -> Order
CREATE TABLE IF NOT EXISTS "public"."ReferenceImage" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "storagePath" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ReferenceImage_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ReferenceImage_orderId_fkey" FOREIGN KEY ("orderId")
    REFERENCES "public"."Order"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "ReferenceImage_orderId_sortOrder_idx"
  ON "public"."ReferenceImage" ("orderId", "sortOrder");

-- 10. OrderStatusHistory -> Order, User (Audit Trail)
CREATE TABLE IF NOT EXISTS "public"."OrderStatusHistory" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "changedById" UUID,
  "fromStatus" "OrderStatus",
  "toStatus" "OrderStatus" NOT NULL,
  "note" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrderStatusHistory_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "OrderStatusHistory_orderId_fkey" FOREIGN KEY ("orderId")
    REFERENCES "public"."Order"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "OrderStatusHistory_changedById_fkey" FOREIGN KEY ("changedById")
    REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "OrderStatusHistory_orderId_createdAt_idx"
  ON "public"."OrderStatusHistory" ("orderId", "createdAt");

-- 11. WorkingSchedule -> User
CREATE TABLE IF NOT EXISTS "public"."WorkingSchedule" (
  "dayOfWeek" INTEGER NOT NULL,
  "isOpen" BOOLEAN NOT NULL DEFAULT TRUE,
  "openTime" TEXT NOT NULL DEFAULT '05:00',
  "closeTime" TEXT NOT NULL DEFAULT '20:00',
  "updatedById" UUID,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkingSchedule_pkey" PRIMARY KEY ("dayOfWeek"),
  CONSTRAINT "WorkingSchedule_updatedById_fkey" FOREIGN KEY ("updatedById")
    REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- 12. BlockedWindow -> User
CREATE TABLE IF NOT EXISTS "public"."BlockedWindow" (
  "id" TEXT NOT NULL,
  "startAt" TIMESTAMPTZ(3) NOT NULL,
  "endAt" TIMESTAMPTZ(3) NOT NULL,
  "reason" TEXT NOT NULL,
  "createdById" UUID,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BlockedWindow_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "BlockedWindow_createdById_fkey" FOREIGN KEY ("createdById")
    REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "BlockedWindow_startAt_endAt_idx"
  ON "public"."BlockedWindow" ("startAt", "endAt");

-- Trigger: Automatically sync Supabase auth.users sign-ups into public."User"
CREATE OR REPLACE FUNCTION "public"."handle_new_user"()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO "public"."User" ("id", "email", "name", "phone", "role", "createdAt", "updatedAt")
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', split_part(COALESCE(NEW.email, 'client'), '@', 1)),
    NEW.raw_user_meta_data ->> 'phone',
    'CLIENT',
    NOW(),
    NOW()
  )
  ON CONFLICT ("id") DO UPDATE SET
    "email" = EXCLUDED."email",
    "name" = COALESCE(EXCLUDED."name", "public"."User"."name"),
    "phone" = COALESCE(EXCLUDED."phone", "public"."User"."phone"),
    "updatedAt" = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS "on_auth_user_created" ON "auth"."users";
CREATE TRIGGER "on_auth_user_created"
  AFTER INSERT ON "auth"."users"
  FOR EACH ROW EXECUTE FUNCTION "public"."handle_new_user"();

-- Enable Row-Level Security (RLS)
ALTER TABLE "public"."User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."ServicePackage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."LookbookItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."PaymentMethod" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."OrderItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."SlotHold" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."PaymentProof" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."ReferenceImage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."OrderStatusHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."WorkingSchedule" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."BlockedWindow" ENABLE ROW LEVEL SECURITY;

-- Public read access for catalog & studio hours
DROP POLICY IF EXISTS "public_read_packages" ON "public"."ServicePackage";
CREATE POLICY "public_read_packages" ON "public"."ServicePackage" FOR SELECT USING ("isActive" = TRUE);

DROP POLICY IF EXISTS "public_read_lookbook" ON "public"."LookbookItem";
CREATE POLICY "public_read_lookbook" ON "public"."LookbookItem" FOR SELECT USING ("isPublished" = TRUE);

DROP POLICY IF EXISTS "public_read_payment_methods" ON "public"."PaymentMethod";
CREATE POLICY "public_read_payment_methods" ON "public"."PaymentMethod" FOR SELECT USING ("isActive" = TRUE);

DROP POLICY IF EXISTS "public_read_working_schedule" ON "public"."WorkingSchedule";
CREATE POLICY "public_read_working_schedule" ON "public"."WorkingSchedule" FOR SELECT USING (TRUE);

-- Client ownership policies tied to auth.uid()
DROP POLICY IF EXISTS "user_self_read" ON "public"."User";
CREATE POLICY "user_self_read" ON "public"."User" FOR SELECT USING (auth.uid() = "id");

DROP POLICY IF EXISTS "user_self_update" ON "public"."User";
CREATE POLICY "user_self_update" ON "public"."User" FOR UPDATE USING (auth.uid() = "id");

DROP POLICY IF EXISTS "order_owner_read" ON "public"."Order";
CREATE POLICY "order_owner_read" ON "public"."Order" FOR SELECT USING (auth.uid() = "userId");

DROP POLICY IF EXISTS "order_item_owner_read" ON "public"."OrderItem";
CREATE POLICY "order_item_owner_read" ON "public"."OrderItem"
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM "public"."Order" o WHERE o."id" = "orderId" AND o."userId" = auth.uid())
  );

DROP POLICY IF EXISTS "order_history_owner_read" ON "public"."OrderStatusHistory";
CREATE POLICY "order_history_owner_read" ON "public"."OrderStatusHistory"
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM "public"."Order" o WHERE o."id" = "orderId" AND o."userId" = auth.uid())
  );

-- Seed 8 ServicePackage rows matching Pricelist.png
INSERT INTO "public"."ServicePackage"
  ("id", "slug", "nameId", "nameEn", "category", "descriptionId", "descriptionEn", "priceIdr", "durationMinutes", "bufferMinutes", "imageUrl", "isAddOn", "sortOrder", "isActive")
VALUES
  ('pkg-graduation', 'graduation', 'Graduation', 'Graduation', 'REGULAR', 'Riasan wisuda segar dan tahan lama untuk acara pagi hingga sore dengan hasil kulit halus.', 'Fresh long-wear graduation makeup crafted for early morning ceremonies and all-day photos.', 275000, 75, 20, '/images/GRADUATION.JPG', FALSE, 1, TRUE),
  ('pkg-wedding-guest', 'wedding-guest', 'Wedding Guest', 'Wedding Guest', 'REGULAR', 'Riasan tamu pernikahan yang elegan dan nyaman untuk sesi resepsi maupun kebaya klasik.', 'Refined wedding guest makeup tailored to complement traditional kebaya or evening attire.', 200000, 60, 15, '/images/Wedding guest.JPG', FALSE, 2, TRUE),
  ('pkg-gradu-family', 'gradu-family', 'Gradu Family', 'Gradu Family', 'REGULAR', 'Riasan hangat dan natural untuk ibu serta anggota keluarga pendamping acara wisuda.', 'Soft, flattering makeup tailored for mothers and family members attending graduation day.', 200000, 60, 15, '/images/Gradu Family .JPG', FALSE, 3, TRUE),
  ('pkg-prom-party', 'prom-or-party', 'Prom or Party', 'Prom or Party', 'SPECIAL_OCCASION', 'Riasan acara malam, prom, atau pesta dengan dimensi mata lembut dan ketahanan kilap terjaga.', 'Evening prom and celebration makeup balancing luminous skin with flash-ready eye definition.', 300000, 75, 20, '/images/Prom_Party.JPG', FALSE, 4, TRUE),
  ('pkg-sweet-seventeen', 'sweet-seventeen', 'Sweet Seventeen', 'Sweet Seventeen', 'SPECIAL_OCCASION', 'Riasan manis dan bercahaya untuk momen ulang tahun ke-17 dengan fokus rona pipi segar.', 'Youthful luminous finish created for Sweet Seventeen celebrations with delicate blush tones.', 325000, 90, 20, '/images/Sweet17.JPG', FALSE, 5, TRUE),
  ('pkg-engagement-prewed', 'engagement-pre-wedding', 'Engagement/Pre wedding', 'Engagement/Pre wedding', 'SPECIAL_OCCASION', 'Riasan presisi tinggi untuk lamaran dan sesi pre-wedding yang rapi di kamera jarak dekat.', 'High-definition complexion artistry tailored for engagement ceremonies and pre-wedding shoots.', 400000, 105, 25, '/images/Engagement.JPG', FALSE, 6, TRUE),
  ('pkg-addon-hairdo', 'addon-hairdo', 'Hairdo start from', 'Hairdo start from', 'ADD_ON', 'Tambahan penataan rambut modern, sanggul lembut, atau styling hijab rapi menyesuaikan busana.', 'Optional clean hairstyling, modern chignon, or structured hijab styling tailored to your look.', 150000, 45, 10, '/images/ritual-kit.jpg', TRUE, 7, TRUE),
  ('pkg-addon-softlens', 'addon-softlens', 'Softlens', 'Softlens', 'ADD_ON', 'Tambahan lensa kontak bening atau warna natural steril untuk kenyamanan sesi riasan.', 'Optional sterile natural-tinted or clear softlens fitting to complete eye definition.', 50000, 10, 0, '/images/ritual-consultation.jpg', TRUE, 8, TRUE)
ON CONFLICT ("id") DO UPDATE SET
  "nameId" = EXCLUDED."nameId",
  "nameEn" = EXCLUDED."nameEn",
  "category" = EXCLUDED."category",
  "descriptionId" = EXCLUDED."descriptionId",
  "descriptionEn" = EXCLUDED."descriptionEn",
  "priceIdr" = EXCLUDED."priceIdr",
  "durationMinutes" = EXCLUDED."durationMinutes",
  "bufferMinutes" = EXCLUDED."bufferMinutes",
  "imageUrl" = EXCLUDED."imageUrl",
  "isAddOn" = EXCLUDED."isAddOn",
  "sortOrder" = EXCLUDED."sortOrder",
  "isActive" = EXCLUDED."isActive",
  "updatedAt" = NOW();

-- Seed LookbookItem rows
INSERT INTO "public"."LookbookItem"
  ("id", "slug", "titleId", "titleEn", "styleTag", "summaryId", "summaryEn", "imageUrl", "packageId", "sortOrder", "isPublished")
VALUES
  ('look-01', 'dewy-silk-bridal', 'Dewy Silk Engagement', 'Dewy Silk Engagement', 'SPECIAL_OCCASION', 'Kulit bercahaya lembut dengan rona rosewood hangat dan mata terdefinisi halus.', 'Luminous silk-skin finish paired with warm rosewood cheeks and softly sculpted eyes.', '/images/look-bridal-silk.jpg', 'pkg-engagement-prewed', 1, TRUE),
  ('look-02', 'rosewood-soft-glam', 'Rosewood Soft Glam', 'Rosewood Soft Glam', 'SPECIAL_OCCASION', 'Keseimbangan pipi blush hangat, eyeliner tipis memanjang, dan bibir berry lembut.', 'Balanced warm blush wash, elongated soft-brown liner, and blurred berry lips.', '/images/look-rosewood-glam.jpg', 'pkg-prom-party', 2, TRUE),
  ('look-03', 'crimson-velvet-editorial', 'Crimson Velvet Celebration', 'Crimson Velvet Celebration', 'SPECIAL_OCCASION', 'Kulit satin nyaris polos dikontraskan dengan bibir velvet merah crimson berpigmen pekat.', 'Barely-there satin complexion anchored by a saturated velvet crimson statement lip.', '/images/look-crimson-editorial.jpg', 'pkg-sweet-seventeen', 3, TRUE),
  ('look-04', 'morning-linen-graduation', 'Morning Linen Graduation', 'Morning Linen Graduation', 'REGULAR', 'Kompleksi segar bernuansa peach-beige untuk sesi wisuda pagi dan foto keluarga luar ruang.', 'Fresh peach-beige complexion designed for early morning graduation ceremonies and outdoor portraits.', '/images/look-morning-grad.jpg', 'pkg-graduation', 4, TRUE)
ON CONFLICT ("id") DO UPDATE SET
  "styleTag" = EXCLUDED."styleTag",
  "packageId" = EXCLUDED."packageId",
  "sortOrder" = EXCLUDED."sortOrder";

-- Seed PaymentMethod rows
INSERT INTO "public"."PaymentMethod"
  ("id", "code", "nameId", "nameEn", "bankName", "accountNumber", "accountHolder", "instructionsId", "instructionsEn", "isActive", "sortOrder")
VALUES
  ('pm-bca', 'BCA_VA', 'Transfer Bank BCA', 'BCA Bank Transfer', 'BCA', '085880001993', 'Make Up by Nicha', 'Transfer nominal DP atau lunas ke rekening BCA lalu konfirmasi kode tiket Anda via WhatsApp 0858-8000-1993.', 'Transfer deposit or full amount to BCA then confirm your ticket code via WhatsApp 0858-8000-1993.', TRUE, 1),
  ('pm-mandiri', 'MANDIRI_TRF', 'Transfer Bank Mandiri', 'Mandiri Bank Transfer', 'Mandiri', '130008581993', 'Make Up by Nicha', 'Lakukan transfer ke rekening Mandiri atas nama Make Up by Nicha dan simpan bukti transfer.', 'Send transfer to Mandiri Make Up by Nicha and keep your payment receipt.', TRUE, 2),
  ('pm-qris', 'QRIS_STUDIO', 'QRIS Make Up by Nicha', 'QRIS Make Up by Nicha', 'QRIS', 'NMID-NICHA-0858', 'Make Up by Nicha', 'Pindai QRIS studio setelah tiket terbit dan unggah bukti transaksi di menu Status Tiket.', 'Scan the studio QRIS after ticket issuance and submit confirmation notes.', TRUE, 3)
ON CONFLICT ("id") DO UPDATE SET
  "nameId" = EXCLUDED."nameId",
  "nameEn" = EXCLUDED."nameEn",
  "isActive" = EXCLUDED."isActive";

-- Seed WorkingSchedule (0=Sunday .. 6=Saturday)
INSERT INTO "public"."WorkingSchedule" ("dayOfWeek", "isOpen", "openTime", "closeTime")
VALUES
  (0, TRUE, '05:00', '20:00'),
  (1, TRUE, '05:00', '20:00'),
  (2, TRUE, '05:00', '20:00'),
  (3, TRUE, '05:00', '20:00'),
  (4, TRUE, '05:00', '20:00'),
  (5, TRUE, '05:00', '20:00'),
  (6, TRUE, '05:00', '20:00')
ON CONFLICT ("dayOfWeek") DO NOTHING;
