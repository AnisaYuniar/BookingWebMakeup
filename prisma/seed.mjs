import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const PACKAGES = [
  {
    id: "pkg-graduation",
    slug: "graduation",
    nameId: "Graduation",
    nameEn: "Graduation",
    category: "REGULAR",
    descriptionId:
      "Riasan wisuda segar dan tahan lama untuk acara pagi hingga sore dengan hasil kulit halus.",
    descriptionEn:
      "Fresh long-wear graduation makeup crafted for early morning ceremonies and all-day photos.",
    priceIdr: 275000,
    durationMinutes: 75,
    bufferMinutes: 20,
    imageUrl: "/images/GRADUATION.JPG",
    isAddOn: false,
    sortOrder: 1,
  },
  {
    id: "pkg-wedding-guest",
    slug: "wedding-guest",
    nameId: "Wedding Guest",
    nameEn: "Wedding Guest",
    category: "REGULAR",
    descriptionId:
      "Riasan tamu pernikahan yang elegan dan nyaman untuk sesi resepsi maupun kebaya klasik.",
    descriptionEn:
      "Refined wedding guest makeup tailored to complement traditional kebaya or evening attire.",
    priceIdr: 200000,
    durationMinutes: 60,
    bufferMinutes: 15,
    imageUrl: "/images/Wedding guest.JPG",
    isAddOn: false,
    sortOrder: 2,
  },
  {
    id: "pkg-gradu-family",
    slug: "gradu-family",
    nameId: "Gradu Family",
    nameEn: "Gradu Family",
    category: "REGULAR",
    descriptionId:
      "Riasan hangat dan natural untuk ibu serta anggota keluarga pendamping acara wisuda.",
    descriptionEn:
      "Soft, flattering makeup tailored for mothers and family members attending graduation day.",
    priceIdr: 200000,
    durationMinutes: 60,
    bufferMinutes: 15,
    imageUrl: "/images/Gradu Family .JPG",
    isAddOn: false,
    sortOrder: 3,
  },
  {
    id: "pkg-prom-party",
    slug: "prom-or-party",
    nameId: "Prom or Party",
    nameEn: "Prom or Party",
    category: "SPECIAL_OCCASION",
    descriptionId:
      "Riasan acara malam, prom, atau pesta dengan dimensi mata lembut dan ketahanan kilap terjaga.",
    descriptionEn:
      "Evening prom and celebration makeup balancing luminous skin with flash-ready eye definition.",
    priceIdr: 300000,
    durationMinutes: 75,
    bufferMinutes: 20,
    imageUrl: "/images/Prom_Party.JPG",
    isAddOn: false,
    sortOrder: 4,
  },
  {
    id: "pkg-sweet-seventeen",
    slug: "sweet-seventeen",
    nameId: "Sweet Seventeen",
    nameEn: "Sweet Seventeen",
    category: "SPECIAL_OCCASION",
    descriptionId:
      "Riasan manis dan bercahaya untuk momen ulang tahun ke-17 dengan fokus rona pipi segar.",
    descriptionEn:
      "Youthful luminous finish created for Sweet Seventeen celebrations with delicate blush tones.",
    priceIdr: 325000,
    durationMinutes: 90,
    bufferMinutes: 20,
    imageUrl: "/images/Sweet17.JPG",
    isAddOn: false,
    sortOrder: 5,
  },
  {
    id: "pkg-engagement-prewed",
    slug: "engagement-pre-wedding",
    nameId: "Engagement/Pre wedding",
    nameEn: "Engagement/Pre wedding",
    category: "SPECIAL_OCCASION",
    descriptionId:
      "Riasan presisi tinggi untuk lamaran dan sesi pre-wedding yang rapi di kamera jarak dekat.",
    descriptionEn:
      "High-definition complexion artistry tailored for engagement ceremonies and pre-wedding shoots.",
    priceIdr: 400000,
    durationMinutes: 105,
    bufferMinutes: 25,
    imageUrl: "/images/Engagement.JPG",
    isAddOn: false,
    sortOrder: 6,
  },
  {
    id: "pkg-addon-hairdo",
    slug: "addon-hairdo",
    nameId: "Hairdo start from",
    nameEn: "Hairdo start from",
    category: "ADD_ON",
    descriptionId:
      "Tambahan penataan rambut modern, sanggul lembut, atau styling hijab rapi menyesuaikan busana.",
    descriptionEn:
      "Optional clean hairstyling, modern chignon, or structured hijab styling tailored to your look.",
    priceIdr: 150000,
    durationMinutes: 45,
    bufferMinutes: 10,
    imageUrl: "/images/ritual-kit.jpg",
    isAddOn: true,
    sortOrder: 7,
  },
  {
    id: "pkg-addon-softlens",
    slug: "addon-softlens",
    nameId: "Softlens",
    nameEn: "Softlens",
    category: "ADD_ON",
    descriptionId:
      "Tambahan lensa kontak bening atau warna natural steril untuk kenyamanan sesi riasan.",
    descriptionEn:
      "Optional sterile natural-tinted or clear softlens fitting to complete eye definition.",
    priceIdr: 50000,
    durationMinutes: 10,
    bufferMinutes: 0,
    imageUrl: "/images/ritual-consultation.jpg",
    isAddOn: true,
    sortOrder: 8,
  },
];

async function main() {
  for (const pkg of PACKAGES) {
    await prisma.servicePackage.upsert({
      where: { id: pkg.id },
      create: pkg,
      update: pkg,
    });
  }

  for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek += 1) {
    await prisma.workingSchedule.upsert({
      where: { dayOfWeek },
      create: { dayOfWeek, isOpen: true, openTime: "05:00", closeTime: "20:00" },
      update: {},
    });
  }

  await prisma.paymentMethod.upsert({
    where: { id: "pm-bca" },
    create: {
      id: "pm-bca",
      code: "BCA_VA",
      nameId: "Transfer Bank BCA",
      nameEn: "BCA Bank Transfer",
      bankName: "BCA",
      accountNumber: "085880001993",
      accountHolder: "Make Up by Nicha",
      instructionsId: "Transfer DP/lunas ke rekening BCA lalu konfirmasi kode tiket.",
      instructionsEn: "Transfer deposit or full payment to BCA then confirm your ticket code.",
      sortOrder: 1,
    },
    update: {},
  });
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
