import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

const ROOT = process.cwd();
loadEnvFile(path.join(ROOT, ".env.local"));
loadEnvFile(path.join(ROOT, ".env"));

const supabaseUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !secretKey || supabaseUrl.includes("your-project")) {
  console.error("Missing SUPABASE_URL or SUPABASE_SECRET_KEY in .env / .env.local.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_USERS = [
  {
    email: "admin@makeupbynicha.com",
    password: "NichaAdmin123!",
    name: "Nicha Atelier (Admin)",
    phone: "085880001993",
    role: "ADMIN",
  },
  {
    email: "salsa.client@makeupbynicha.com",
    password: "NichaClient123!",
    name: "Salsa Kirana",
    phone: "081234567890",
    role: "CLIENT",
  },
  {
    email: "nadia.client@makeupbynicha.com",
    password: "NichaClient123!",
    name: "Nadia Putri",
    phone: "081987654321",
    role: "CLIENT",
  },
];

function wibDateIso(dayOffset, hour, minute = 0) {
  const now = new Date();
  const base = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + dayOffset),
  );
  const yyyy = base.getUTCFullYear();
  const mm = String(base.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(base.getUTCDate()).padStart(2, "0");
  const hh = String(hour).padStart(2, "0");
  const min = String(minute).padStart(2, "0");
  return new Date(`${yyyy}-${mm}-${dd}T${hh}:${min}:00+07:00`).toISOString();
}

function addMinutesIso(iso, minutes) {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}

async function ensureDemoUser(spec) {
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listErr) throw listErr;

  const existing = listData.users.find(
    (u) => u.email?.toLowerCase() === spec.email.toLowerCase(),
  );

  let userId;
  if (existing) {
    const { data: updated, error: updErr } =
      await supabase.auth.admin.updateUserById(existing.id, {
        password: spec.password,
        email_confirm: true,
        app_metadata: { role: spec.role },
        user_metadata: { full_name: spec.name, phone: spec.phone },
      });
    if (updErr) throw updErr;
    userId = updated.user.id;
  } else {
    const { data: created, error: createErr } =
      await supabase.auth.admin.createUser({
        email: spec.email,
        password: spec.password,
        email_confirm: true,
        app_metadata: { role: spec.role },
        user_metadata: { full_name: spec.name, phone: spec.phone },
      });
    if (createErr) throw createErr;
    userId = created.user.id;
  }

  const { error: dbErr } = await supabase.from("User").upsert(
    {
      id: userId,
      email: spec.email,
      name: spec.name,
      phone: spec.phone,
      role: spec.role,
      updatedAt: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (dbErr) throw dbErr;

  return userId;
}

async function uploadSampleAsset(bucket, storagePath, localRelPath) {
  const fullPath = path.join(ROOT, localRelPath);
  const buffer = fs.readFileSync(fullPath);
  const { error } = await supabase.storage
    .from(bucket)
    .upload(storagePath, buffer, {
      contentType: "image/jpeg",
      upsert: true,
    });
  if (error) {
    throw new Error(`Storage upload (${bucket}/${storagePath}) failed: ${error.message}`);
  }
  return storagePath;
}

async function main() {
  console.log("1/4 Ensuring demo Auth + User accounts...");
  const userIds = {};
  for (const spec of DEMO_USERS) {
    userIds[spec.email] = await ensureDemoUser(spec);
  }

  const adminId = userIds["admin@makeupbynicha.com"];
  const salsaId = userIds["salsa.client@makeupbynicha.com"];
  const nadiaId = userIds["nadia.client@makeupbynicha.com"];

  console.log("2/4 Uploading sample reference & payment proof images...");
  const proofPendingPath = await uploadSampleAsset(
    "payment-proofs",
    "seed/proof-waiting.jpg",
    "public/images/GRADUATION.JPG",
  );
  const proofRejectedPath = await uploadSampleAsset(
    "payment-proofs",
    "seed/proof-rejected.jpg",
    "public/images/Prom_Party.JPG",
  );
  const proofApprovedPath = await uploadSampleAsset(
    "payment-proofs",
    "seed/proof-approved.jpg",
    "public/images/Engagement.JPG",
  );
  const refLook1Path = await uploadSampleAsset(
    "booking-references",
    "seed/ref-bridal.jpg",
    "public/images/look-bridal-silk.jpg",
  );
  const refLook2Path = await uploadSampleAsset(
    "booking-references",
    "seed/ref-rosewood.jpg",
    "public/images/look-rosewood-glam.jpg",
  );

  console.log("3/4 Seeding multi-condition orders & slot holds...");
  const nowIso = new Date().toISOString();
  const plus2HoursIso = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  const minus3HoursIso = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();

  const seedOrders = [
    {
      id: "ord-seed-01-pending",
      trackingCode: "NCHA-SEED01",
      userId: salsaId,
      paymentMethodId: "pm-bca",
      locale: "id",
      customerName: "Salsa Kirana",
      customerEmail: "salsa.client@makeupbynicha.com",
      customerPhone: "081234567890",
      serviceLocation: "STUDIO",
      serviceAddress: null,
      travelBufferMinutes: 0,
      slotStart: wibDateIso(1, 7, 0),
      durationMinutes: 95,
      totalAmountIdr: 275000,
      skinNotes: "Kulit kombinasi, area T-zone agak berminyak.",
      status: "PENDING_PAYMENT",
      expiresAt: plus2HoursIso,
      lockState: "HELD",
      items: [
        {
          id: "oi-seed-01",
          packageId: "pkg-graduation",
          quantity: 1,
          unitPriceIdr: 275000,
          unitDurationMinutes: 75,
        },
      ],
      references: [{ id: "ref-seed-01", storagePath: refLook1Path, sortOrder: 1 }],
      proofs: [],
      history: [
        {
          id: "hist-seed-01a",
          changedById: salsaId,
          fromStatus: null,
          toStatus: "PENDING_PAYMENT",
          note: "Order dibuat, menunggu unggahan bukti transfer dalam 2 jam.",
          createdAt: nowIso,
        },
      ],
    },
    {
      id: "ord-seed-02-waiting",
      trackingCode: "NCHA-SEED02",
      userId: salsaId,
      paymentMethodId: "pm-mandiri",
      locale: "id",
      customerName: "Salsa Kirana",
      customerEmail: "salsa.client@makeupbynicha.com",
      customerPhone: "081234567890",
      serviceLocation: "HOME_SERVICE",
      serviceAddress: "Jl. Kemang Timur No. 18, Jakarta Selatan",
      travelBufferMinutes: 30,
      slotStart: wibDateIso(2, 6, 0),
      durationMinutes: 160,
      totalAmountIdr: 550000,
      skinNotes: "Kulit sensitif terhadap parfum, mohon pakai primer gentle.",
      status: "WAITING_VERIFICATION",
      expiresAt: plus2HoursIso,
      lockState: "HELD",
      items: [
        {
          id: "oi-seed-02a",
          packageId: "pkg-engagement-prewed",
          quantity: 1,
          unitPriceIdr: 400000,
          unitDurationMinutes: 105,
        },
        {
          id: "oi-seed-02b",
          packageId: "pkg-addon-hairdo",
          quantity: 1,
          unitPriceIdr: 150000,
          unitDurationMinutes: 45,
        },
      ],
      references: [
        { id: "ref-seed-02a", storagePath: refLook1Path, sortOrder: 1 },
        { id: "ref-seed-02b", storagePath: refLook2Path, sortOrder: 2 },
      ],
      proofs: [
        {
          id: "prf-seed-02",
          paymentMethodId: "pm-mandiri",
          reviewedById: null,
          storagePath: proofPendingPath,
          bankSenderName: "Salsa Kirana",
          referenceNumber: "MDR-20261208-002",
          reviewStatus: "PENDING",
          adminNote: null,
          uploadedAt: nowIso,
          reviewedAt: null,
        },
      ],
      history: [
        {
          id: "hist-seed-02a",
          changedById: salsaId,
          fromStatus: null,
          toStatus: "PENDING_PAYMENT",
          note: "Reservasi Home Service dibuat.",
          createdAt: minus3HoursIso,
        },
        {
          id: "hist-seed-02b",
          changedById: salsaId,
          fromStatus: "PENDING_PAYMENT",
          toStatus: "WAITING_VERIFICATION",
          note: "Bukti transfer Bank Mandiri diunggah, menunggu review Admin.",
          createdAt: nowIso,
        },
      ],
    },
    {
      id: "ord-seed-03-rejected",
      trackingCode: "NCHA-SEED03",
      userId: salsaId,
      paymentMethodId: "pm-qris",
      locale: "id",
      customerName: "Salsa Kirana",
      customerEmail: "salsa.client@makeupbynicha.com",
      customerPhone: "081234567890",
      serviceLocation: "STUDIO",
      serviceAddress: null,
      travelBufferMinutes: 0,
      slotStart: wibDateIso(3, 9, 0),
      durationMinutes: 95,
      totalAmountIdr: 300000,
      skinNotes: "Ingin look soft glam dengan lip tint berry.",
      status: "PAYMENT_REJECTED",
      expiresAt: plus2HoursIso,
      lockState: "HELD",
      items: [
        {
          id: "oi-seed-03",
          packageId: "pkg-prom-party",
          quantity: 1,
          unitPriceIdr: 300000,
          unitDurationMinutes: 75,
        },
      ],
      references: [],
      proofs: [
        {
          id: "prf-seed-03",
          paymentMethodId: "pm-qris",
          reviewedById: adminId,
          storagePath: proofRejectedPath,
          bankSenderName: "Salsa Kirana",
          referenceNumber: "QRIS-9910",
          reviewStatus: "REJECTED",
          adminNote:
            "Foto bukti transfer buram dan nominal belum terbaca jelas. Mohon unggah ulang screenshot mutasi lengkap.",
          uploadedAt: minus3HoursIso,
          reviewedAt: nowIso,
        },
      ],
      history: [
        {
          id: "hist-seed-03a",
          changedById: salsaId,
          fromStatus: null,
          toStatus: "PENDING_PAYMENT",
          note: "Order dibuat.",
          createdAt: minus3HoursIso,
        },
        {
          id: "hist-seed-03b",
          changedById: salsaId,
          fromStatus: "PENDING_PAYMENT",
          toStatus: "WAITING_VERIFICATION",
          note: "Bukti QRIS diunggah.",
          createdAt: minus3HoursIso,
        },
        {
          id: "hist-seed-03c",
          changedById: adminId,
          fromStatus: "WAITING_VERIFICATION",
          toStatus: "PAYMENT_REJECTED",
          note: "Foto bukti transfer buram dan nominal belum terbaca jelas.",
          createdAt: nowIso,
        },
      ],
    },
    {
      id: "ord-seed-04-verified-today",
      trackingCode: "NCHA-SEED04",
      userId: salsaId,
      paymentMethodId: "pm-bca",
      locale: "id",
      customerName: "Salsa Kirana",
      customerEmail: "salsa.client@makeupbynicha.com",
      customerPhone: "081234567890",
      serviceLocation: "STUDIO",
      serviceAddress: null,
      travelBufferMinutes: 0,
      slotStart: wibDateIso(0, 14, 0),
      durationMinutes: 110,
      totalAmountIdr: 325000,
      skinNotes: "Skin normal, preferensi dewy finish.",
      status: "VERIFIED_PAID",
      expiresAt: plus2HoursIso,
      lockState: "CONFIRMED",
      items: [
        {
          id: "oi-seed-04",
          packageId: "pkg-sweet-seventeen",
          quantity: 1,
          unitPriceIdr: 325000,
          unitDurationMinutes: 90,
        },
      ],
      references: [{ id: "ref-seed-04", storagePath: refLook2Path, sortOrder: 1 }],
      proofs: [
        {
          id: "prf-seed-04",
          paymentMethodId: "pm-bca",
          reviewedById: adminId,
          storagePath: proofApprovedPath,
          bankSenderName: "Salsa Kirana",
          referenceNumber: "BCA-20261208-004",
          reviewStatus: "APPROVED",
          adminNote: "Mutasi BCA terkonfirmasi lunas.",
          uploadedAt: minus3HoursIso,
          reviewedAt: nowIso,
        },
      ],
      history: [
        {
          id: "hist-seed-04a",
          changedById: adminId,
          fromStatus: "WAITING_VERIFICATION",
          toStatus: "VERIFIED_PAID",
          note: "Pembayaran diverifikasi admin dan slot dikunci permanen.",
          createdAt: nowIso,
        },
      ],
    },
    {
      id: "ord-seed-05-completed",
      trackingCode: "NCHA-SEED05",
      userId: salsaId,
      paymentMethodId: "pm-bca",
      locale: "id",
      customerName: "Salsa Kirana",
      customerEmail: "salsa.client@makeupbynicha.com",
      customerPhone: "081234567890",
      serviceLocation: "STUDIO",
      serviceAddress: null,
      travelBufferMinutes: 0,
      slotStart: wibDateIso(-3, 8, 0),
      durationMinutes: 75,
      totalAmountIdr: 200000,
      skinNotes: "Wedding guest kebaya klasik.",
      status: "COMPLETED",
      expiresAt: minus3HoursIso,
      lockState: "CONFIRMED",
      items: [
        {
          id: "oi-seed-05",
          packageId: "pkg-wedding-guest",
          quantity: 1,
          unitPriceIdr: 200000,
          unitDurationMinutes: 60,
        },
      ],
      references: [],
      proofs: [
        {
          id: "prf-seed-05",
          paymentMethodId: "pm-bca",
          reviewedById: adminId,
          storagePath: proofApprovedPath,
          bankSenderName: "Salsa Kirana",
          referenceNumber: "BCA-20261205-005",
          reviewStatus: "APPROVED",
          adminNote: "Lunas.",
          uploadedAt: wibDateIso(-4, 10, 0),
          reviewedAt: wibDateIso(-4, 11, 0),
        },
      ],
      history: [
        {
          id: "hist-seed-05a",
          changedById: adminId,
          fromStatus: "VERIFIED_PAID",
          toStatus: "COMPLETED",
          note: "Sesi makeup selesai dilaksanakan.",
          createdAt: wibDateIso(-3, 10, 0),
        },
      ],
    },
    {
      id: "ord-seed-06-cancelled",
      trackingCode: "NCHA-SEED06",
      userId: salsaId,
      paymentMethodId: "pm-bca",
      locale: "id",
      customerName: "Salsa Kirana",
      customerEmail: "salsa.client@makeupbynicha.com",
      customerPhone: "081234567890",
      serviceLocation: "HOME_SERVICE",
      serviceAddress: "Jl. Senopati No. 45, Jakarta Selatan",
      travelBufferMinutes: 30,
      slotStart: wibDateIso(5, 10, 0),
      durationMinutes: 105,
      totalAmountIdr: 200000,
      skinNotes: null,
      status: "CANCELLED",
      expiresAt: plus2HoursIso,
      lockState: "RELEASED",
      items: [
        {
          id: "oi-seed-06",
          packageId: "pkg-gradu-family",
          quantity: 1,
          unitPriceIdr: 200000,
          unitDurationMinutes: 60,
        },
      ],
      references: [],
      proofs: [],
      history: [
        {
          id: "hist-seed-06a",
          changedById: adminId,
          fromStatus: "PENDING_PAYMENT",
          toStatus: "CANCELLED",
          note: "Dibatalkan atas permintaan klien, slot dilepas.",
          createdAt: nowIso,
        },
      ],
    },
    {
      id: "ord-seed-07-expired",
      trackingCode: "NCHA-SEED07",
      userId: salsaId,
      paymentMethodId: "pm-bca",
      locale: "id",
      customerName: "Salsa Kirana",
      customerEmail: "salsa.client@makeupbynicha.com",
      customerPhone: "081234567890",
      serviceLocation: "STUDIO",
      serviceAddress: null,
      travelBufferMinutes: 0,
      slotStart: wibDateIso(-1, 13, 0),
      durationMinutes: 95,
      totalAmountIdr: 275000,
      skinNotes: null,
      status: "EXPIRED",
      expiresAt: minus3HoursIso,
      lockState: "RELEASED",
      items: [
        {
          id: "oi-seed-07",
          packageId: "pkg-graduation",
          quantity: 1,
          unitPriceIdr: 275000,
          unitDurationMinutes: 75,
        },
      ],
      references: [],
      proofs: [],
      history: [
        {
          id: "hist-seed-07a",
          changedById: null,
          fromStatus: "PENDING_PAYMENT",
          toStatus: "EXPIRED",
          note: "Melewati batas hold 2 jam tanpa bukti transfer.",
          createdAt: minus3HoursIso,
        },
      ],
    },
    {
      id: "ord-seed-08-other-client",
      trackingCode: "NCHA-SEED08",
      userId: nadiaId,
      paymentMethodId: "pm-bca",
      locale: "en",
      customerName: "Nadia Putri",
      customerEmail: "nadia.client@makeupbynicha.com",
      customerPhone: "081987654321",
      serviceLocation: "STUDIO",
      serviceAddress: null,
      travelBufferMinutes: 0,
      slotStart: wibDateIso(6, 11, 0),
      durationMinutes: 130,
      totalAmountIdr: 450000,
      skinNotes: "Soft satin complexion + clear softlens.",
      status: "WAITING_VERIFICATION",
      expiresAt: plus2HoursIso,
      lockState: "HELD",
      items: [
        {
          id: "oi-seed-08a",
          packageId: "pkg-engagement-prewed",
          quantity: 1,
          unitPriceIdr: 400000,
          unitDurationMinutes: 105,
        },
        {
          id: "oi-seed-08b",
          packageId: "pkg-addon-softlens",
          quantity: 1,
          unitPriceIdr: 50000,
          unitDurationMinutes: 10,
        },
      ],
      references: [{ id: "ref-seed-08", storagePath: refLook1Path, sortOrder: 1 }],
      proofs: [
        {
          id: "prf-seed-08",
          paymentMethodId: "pm-bca",
          reviewedById: null,
          storagePath: proofPendingPath,
          bankSenderName: "Nadia Putri",
          referenceNumber: "BCA-NADIA-008",
          reviewStatus: "PENDING",
          adminNote: null,
          uploadedAt: nowIso,
          reviewedAt: null,
        },
      ],
      history: [
        {
          id: "hist-seed-08a",
          changedById: nadiaId,
          fromStatus: "PENDING_PAYMENT",
          toStatus: "WAITING_VERIFICATION",
          note: "Uploaded BCA payment receipt (client #2 isolation test).",
          createdAt: nowIso,
        },
      ],
    },
    {
      id: "ord-seed-09-guest-claim",
      trackingCode: "NCHA-SEED09",
      userId: null,
      paymentMethodId: "pm-bca",
      locale: "id",
      customerName: "Salsa Kirana (Guest)",
      customerEmail: "salsa.client@makeupbynicha.com",
      customerPhone: "081234567890",
      serviceLocation: "STUDIO",
      serviceAddress: null,
      travelBufferMinutes: 0,
      slotStart: wibDateIso(7, 13, 0),
      durationMinutes: 95,
      totalAmountIdr: 275000,
      skinNotes: "Order tamu sebelum login (otomatis ter-klaim saat Salsa masuk /dashboard).",
      status: "PENDING_PAYMENT",
      expiresAt: plus2HoursIso,
      lockState: "HELD",
      items: [
        {
          id: "oi-seed-09",
          packageId: "pkg-graduation",
          quantity: 1,
          unitPriceIdr: 275000,
          unitDurationMinutes: 75,
        },
      ],
      references: [],
      proofs: [],
      history: [
        {
          id: "hist-seed-09a",
          changedById: null,
          fromStatus: null,
          toStatus: "PENDING_PAYMENT",
          note: "Guest checkout sebelum login.",
          createdAt: nowIso,
        },
      ],
    },
  ];

  for (const order of seedOrders) {
    const slotEnd = addMinutesIso(order.slotStart, order.durationMinutes);
    const tokenHash = crypto
      .createHash("sha256")
      .update(`${order.trackingCode}:${order.customerEmail}`)
      .digest("hex");

    const { error: orderErr } = await supabase.from("Order").upsert(
      {
        id: order.id,
        trackingCode: order.trackingCode,
        accessTokenHash: tokenHash,
        userId: order.userId,
        paymentMethodId: order.paymentMethodId,
        locale: order.locale,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone,
        serviceLocation: order.serviceLocation,
        serviceAddress: order.serviceAddress,
        travelBufferMinutes: order.travelBufferMinutes,
        slotStart: order.slotStart,
        slotEnd,
        totalAmountIdr: order.totalAmountIdr,
        skinNotes: order.skinNotes,
        status: order.status,
        expiresAt: order.expiresAt,
        updatedAt: nowIso,
      },
      { onConflict: "id" },
    );
    if (orderErr) throw orderErr;

    await supabase.from("OrderItem").delete().eq("orderId", order.id);
    await supabase.from("OrderItem").insert(
      order.items.map((item) => ({
        ...item,
        orderId: order.id,
      })),
    );

    const { error: holdErr } = await supabase.from("SlotHold").upsert(
      {
        id: `hold-${order.id}`,
        orderId: order.id,
        startAt: order.slotStart,
        endAt: slotEnd,
        lockState: order.lockState,
        expiresAt: order.expiresAt,
      },
      { onConflict: "orderId" },
    );
    if (holdErr) throw holdErr;

    await supabase.from("ReferenceImage").delete().eq("orderId", order.id);
    if (order.references.length > 0) {
      await supabase.from("ReferenceImage").insert(
        order.references.map((r) => ({ ...r, orderId: order.id })),
      );
    }

    await supabase.from("PaymentProof").delete().eq("orderId", order.id);
    if (order.proofs.length > 0) {
      await supabase.from("PaymentProof").insert(
        order.proofs.map((p) => ({ ...p, orderId: order.id })),
      );
    }

    await supabase.from("OrderStatusHistory").delete().eq("orderId", order.id);
    if (order.history.length > 0) {
      await supabase.from("OrderStatusHistory").insert(
        order.history.map((h) => ({ ...h, orderId: order.id })),
      );
    }
  }

  console.log("4/4 Seeding BlockedWindow sample...");
  const { error: blkErr } = await supabase.from("BlockedWindow").upsert(
    {
      id: "blk-seed-cuti",
      startAt: wibDateIso(10, 5, 0),
      endAt: wibDateIso(10, 20, 0),
      reason: "Cuti Acara Keluarga (Seed Demo)",
      createdById: adminId,
    },
    { onConflict: "id" },
  );
  if (blkErr) throw blkErr;

  console.log("\nSeed completed cleanly! Demo accounts:");
  for (const u of DEMO_USERS) {
    console.log(`- [${u.role}] ${u.email} / ${u.password}`);
  }
  console.log("Orders seeded: NCHA-SEED01 through NCHA-SEED09 + 1 BlockedWindow.");
}

main().catch((err) => {
  console.error("Panel seed failed:", err);
  process.exit(1);
});
