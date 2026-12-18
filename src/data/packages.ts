import { BOOKING_SLOT_MINUTES } from "@/lib/booking/constants";

export type PackageCategory = "REGULAR" | "SPECIAL_OCCASION" | "ADD_ON";

export type ServicePackageData = {
  id: string;
  slug: string;
  category: PackageCategory;
  nameId: string;
  nameEn: string;
  descriptionId: string;
  descriptionEn: string;
  includesId: string[];
  includesEn: string[];
  priceIdr: number;
  durationMinutes: number;
  bufferMinutes: number;
  imageUrl: string;
  isAddOn?: boolean;
  sortOrder: number;
  isActive: boolean;
  placeholder: boolean;
};

export const servicePackages: ServicePackageData[] = [
  {
    id: "pkg-graduation",
    slug: "graduation",
    category: "REGULAR",
    nameId: "Graduation",
    nameEn: "Graduation",
    descriptionId:
      "Riasan wisuda segar dan tahan lama untuk acara pagi hingga sore dengan kompleksi halus ringan.",
    descriptionEn:
      "Fresh long-wear graduation makeup crafted for early morning ceremonies and all-day photos.",
    includesId: [
      "Skin prep cepat & primer tahan keringat",
      "Kompleksi ringan anti-oksidasi",
      "Bulu mata natural-volume nyaman dipakai",
    ],
    includesEn: [
      "Express skin prep & humidity-proof primer",
      "Breathable oxidation-resistant complexion",
      "Featherlight natural-volume lashes",
    ],
    priceIdr: 275000,
    durationMinutes: BOOKING_SLOT_MINUTES,
    bufferMinutes: 0,
    imageUrl: "/images/GRADUATION.JPG",
    isAddOn: false,
    sortOrder: 1,
    isActive: true,
    placeholder: false,
  },
  {
    id: "pkg-wedding-guest",
    slug: "wedding-guest",
    category: "REGULAR",
    nameId: "Wedding Guest",
    nameEn: "Wedding Guest",
    descriptionId:
      "Riasan tamu pernikahan yang elegan dan nyaman untuk resepsi siang maupun malam serta paduan kebaya.",
    descriptionEn:
      "Refined wedding guest makeup tailored to complement traditional kebaya or evening attire.",
    includesId: [
      "Hidrasi kulit sesuai kebutuhan acara",
      "Palet mata & pipi warm rosewood atau peach",
      "Ketahanan base hingga akhir resepsi",
    ],
    includesEn: [
      "Balanced skin prep matched to event duration",
      "Warm rosewood or soft-peach eye and cheek harmony",
      "Humidity-balanced finish through the reception",
    ],
    priceIdr: 200000,
    durationMinutes: BOOKING_SLOT_MINUTES,
    bufferMinutes: 0,
    imageUrl: "/images/Wedding guest.JPG",
    isAddOn: false,
    sortOrder: 2,
    isActive: true,
    placeholder: false,
  },
  {
    id: "pkg-gradu-family",
    slug: "gradu-family",
    category: "REGULAR",
    nameId: "Gradu Family",
    nameEn: "Gradu Family",
    descriptionId:
      "Riasan hangat dan natural untuk ibu maupun keluarga pendamping wisuda agar tetap segar difoto.",
    descriptionEn:
      "Soft, flattering makeup tailored for mothers and family members attending graduation day.",
    includesId: [
      "Finishing satin lembut ramah garis ekspresi",
      "Nuansa netral hangat cocok untuk kebaya keluarga",
      "Bulu mata ringan natural",
    ],
    includesEn: [
      "Soft satin complexion flattering for natural expression",
      "Warm neutral palette cohesive with family attire",
      "Delicate natural lash layering",
    ],
    priceIdr: 200000,
    durationMinutes: BOOKING_SLOT_MINUTES,
    bufferMinutes: 0,
    imageUrl: "/images/Gradu Family .JPG",
    isAddOn: false,
    sortOrder: 3,
    isActive: true,
    placeholder: false,
  },
  {
    id: "pkg-prom-party",
    slug: "prom-or-party",
    category: "SPECIAL_OCCASION",
    nameId: "Prom or Party",
    nameEn: "Prom or Party",
    descriptionId:
      "Riasan malam untuk prom atau pesta dengan dimensi mata lembut, shimmer terukur, dan bebas kilap berlebih.",
    descriptionEn:
      "Evening prom and celebration makeup balancing luminous skin with flash-ready eye definition.",
    includesId: [
      "Kontrol kilap T-zone untuk pencahayaan malam",
      "Sentuhan shimmer atau eyeliner terukur",
      "Bibir stain atau velvet tahan lama",
    ],
    includesEn: [
      "Targeted T-zone oil control for evening flash",
      "Measured shimmer or sleek liner accent",
      "Long-wear blurred stain or velvet lip finish",
    ],
    priceIdr: 300000,
    durationMinutes: BOOKING_SLOT_MINUTES,
    bufferMinutes: 0,
    imageUrl: "/images/Prom_Party.JPG",
    isAddOn: false,
    sortOrder: 4,
    isActive: true,
    placeholder: false,
  },
  {
    id: "pkg-sweet-seventeen",
    slug: "sweet-seventeen",
    category: "SPECIAL_OCCASION",
    nameId: "Sweet Seventeen",
    nameEn: "Sweet Seventeen",
    descriptionId:
      "Riasan manis dan bercahaya untuk momen ulang tahun ke-17 dengan fokus rona pipi segar dan mata cerah.",
    descriptionEn:
      "Youthful luminous finish created for Sweet Seventeen celebrations with delicate blush tones.",
    includesId: [
      "Kompleksi bercahaya alami (fresh glass-satin)",
      "Rona pipi blush lembut sesuai gaun acara",
      "Sentuhan highlight halus di sudut mata",
    ],
    includesEn: [
      "Fresh luminous glass-satin base",
      "Custom soft blush placement matched to gown tone",
      "Micro inner-corner highlight for camera sparkle",
    ],
    priceIdr: 325000,
    durationMinutes: BOOKING_SLOT_MINUTES,
    bufferMinutes: 0,
    imageUrl: "/images/Sweet17.JPG",
    isAddOn: false,
    sortOrder: 5,
    isActive: true,
    placeholder: false,
  },
  {
    id: "pkg-engagement-prewed",
    slug: "engagement-pre-wedding",
    category: "SPECIAL_OCCASION",
    nameId: "Engagement/Pre wedding",
    nameEn: "Engagement/Pre wedding",
    descriptionId:
      "Riasan presisi tinggi untuk acara lamaran dan pemotretan pre-wedding yang rapi di kamera jarak dekat.",
    descriptionEn:
      "High-definition complexion artistry tailored for engagement ceremonies and pre-wedding shoots.",
    includesId: [
      "Skin prep berlapis agar riasan menyatu sempurna",
      "Konsultasi moodboard & tone busana pasangan",
      "Bulu mata custom + touch-up bibir mini",
    ],
    includesEn: [
      "Layered hydration prep for smooth close-up texture",
      "Moodboard & couple attire shade alignment",
      "Custom lash mapping + mini lip touch-up kit",
    ],
    priceIdr: 400000,
    durationMinutes: BOOKING_SLOT_MINUTES,
    bufferMinutes: 0,
    imageUrl: "/images/Engagement.JPG",
    isAddOn: false,
    sortOrder: 6,
    isActive: true,
    placeholder: false,
  },
  {
    id: "pkg-addon-hairdo",
    slug: "addon-hairdo",
    category: "ADD_ON",
    nameId: "Hairdo start from",
    nameEn: "Hairdo start from",
    descriptionId:
      "Tambahan penataan rambut modern, wave lembut, sanggul klasik, atau styling hijab rapi sesuai busana.",
    descriptionEn:
      "Optional clean hairstyling, soft waves, modern chignon, or structured hijab styling tailored to your attire.",
    includesId: [
      "Heat protectant & hairspray berketahanan tinggi",
      "Pinning & pembentukan volume rapi",
    ],
    includesEn: [
      "Heat protection prep & flexible long-hold spray",
      "Structured pinning tailored to neckline or veil",
    ],
    priceIdr: 150000,
    durationMinutes: BOOKING_SLOT_MINUTES,
    bufferMinutes: 0,
    imageUrl: "/images/ritual-kit.jpg",
    isAddOn: true,
    sortOrder: 7,
    isActive: true,
    placeholder: false,
  },
  {
    id: "pkg-addon-softlens",
    slug: "addon-softlens",
    category: "ADD_ON",
    nameId: "Softlens",
    nameEn: "Softlens",
    descriptionId:
      "Tambahan lensa kontak bening atau warna natural steril (normal) untuk menyempurnakan sorot mata.",
    descriptionEn:
      "Optional sterile natural-tinted or clear softlens fitting to complete eye definition.",
    includesId: [
      "Pilihan warna natural cokelat atau abu lembut",
      "Sudah termasuk cairan bilas steril & case baru",
    ],
    includesEn: [
      "Choice of soft natural brown or subtle grey finish",
      "Includes sterile solution & fresh lens case",
    ],
    priceIdr: 50000,
    durationMinutes: BOOKING_SLOT_MINUTES,
    bufferMinutes: 0,
    imageUrl: "/images/ritual-consultation.jpg",
    isAddOn: true,
    sortOrder: 8,
    isActive: true,
    placeholder: false,
  },
];
