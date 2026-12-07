export type PackageCategory = "BRIDAL" | "GRADUATION" | "EDITORIAL" | "PARTY";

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
  isActive: boolean;
  placeholder: boolean;
};

export const servicePackages: ServicePackageData[] = [
  {
    id: "pkg-bridal-signature",
    slug: "bridal-signature",
    category: "BRIDAL",
    nameId: "Bridal Atelier Signature",
    nameEn: "Bridal Atelier Signature",
    descriptionId:
      "Riasan pengantin bertekstur kulit halus tahan hingga 14 jam, lengkap dengan skin prep intensif dan pemasangan veil atau hijab styling dasar.",
    descriptionEn:
      "Long-wear bridal complexion built to hold up to 14 hours, including intensive skin prep and basic veil or hijab placement.",
    includesId: [
      "Skin prep berlapis sesuai kondisi kulit",
      "Bulu mata custom natural-volume",
      "Touch-up lipkit mini untuk acara",
    ],
    includesEn: [
      "Layered skin prep matched to skin type",
      "Custom natural-volume lash layering",
      "Mini lip touch-up kit for the reception",
    ],
    priceIdr: 3500000,
    durationMinutes: 120,
    bufferMinutes: 30,
    imageUrl: "/images/look-bridal-silk.jpg",
    isActive: true,
    placeholder: true,
  },
  {
    id: "pkg-graduation-radiance",
    slug: "graduation-radiance",
    category: "GRADUATION",
    nameId: "Graduation Soft Radiance",
    nameEn: "Graduation Soft Radiance",
    descriptionId:
      "Kompleksi ringan anti-oksidasi yang tetap segar di bawah terik maupun lampu aula wisuda, tersedia mulai slot subuh 05:00 WIB.",
    descriptionEn:
      "Breathable, oxidation-resistant finish built for early morning ceremonies and auditorium flash, open from 05:00 WIB.",
    includesId: [
      "Hidrasi cepat & primer tahan keringat",
      "Dimensi mata soft-taupe atau rose",
      "Penataan rambut rapi atau hijab do",
    ],
    includesEn: [
      "Express hydration & humidity-proof primer",
      "Soft-taupe or muted-rose eye definition",
      "Clean hairstyling or structured hijab styling",
    ],
    priceIdr: 750000,
    durationMinutes: 75,
    bufferMinutes: 20,
    imageUrl: "/images/look-morning-grad.jpg",
    isActive: true,
    placeholder: true,
  },
  {
    id: "pkg-editorial-crimson",
    slug: "editorial-crimson",
    category: "EDITORIAL",
    nameId: "Editorial Campaign Look",
    nameEn: "Editorial Campaign Look",
    descriptionId:
      "Riasan presisi tinggi untuk pemotretan lookbook, pre-wedding studio, atau kampanye brand dengan fokus tekstur kulit nyata.",
    descriptionEn:
      "High-definition artistry tailored for studio lookbooks, pre-wedding shoots, and brand campaigns prioritizing real skin texture.",
    includesId: [
      "Penyesuaian arah warna sesuai moodboard",
      "Finishing satin atau velvet crimson statement",
      "Konsultasi pencahayaan flash studio",
    ],
    includesEn: [
      "Color direction calibrated to your moodboard",
      "Satin glow or velvet crimson statement finish",
      "Studio flash and daylight balance check",
    ],
    priceIdr: 1450000,
    durationMinutes: 105,
    bufferMinutes: 30,
    imageUrl: "/images/look-crimson-editorial.jpg",
    isActive: true,
    placeholder: true,
  },
  {
    id: "pkg-party-bridesmaid",
    slug: "party-bridesmaid",
    category: "PARTY",
    nameId: "Bridesmaid & Evening Glam",
    nameEn: "Bridesmaid & Evening Glam",
    descriptionId:
      "Riasan hangat untuk pendamping pengantin, ibu mempelai, atau tamu acara malam. Mudah digabungkan beberapa kuantitas dalam satu tanggal.",
    descriptionEn:
      "Warm, cohesive glam for bridesmaids, mothers of the bride, or evening guests. Add multiple seats under one event date.",
    includesId: [
      "Base ringan tahan minyak & lembap",
      "Palet blush-beige atau berry lembut",
      "Pemasangan bulu mata natural",
    ],
    includesEn: [
      "Humidity-balanced lightweight complexion",
      "Soft blush-beige or berry cheek and lip harmony",
      "Featherlight individual or strip lashes",
    ],
    priceIdr: 650000,
    durationMinutes: 60,
    bufferMinutes: 20,
    imageUrl: "/images/look-rosewood-glam.jpg",
    isActive: true,
    placeholder: true,
  },
];
