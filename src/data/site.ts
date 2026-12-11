// Assumptions marked placeholder: true must be replaced with Nicha's verified studio details before production launch.

export const site = {
  name: "Make Up by Nicha",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://127.0.0.1:4400",
  email: "hello@makeupbynicha.studio",
  instagram: "https://instagram.com/makeup.bynicha",
  instagramHandle: "@makeup.bynicha",
  whatsappDisplay: "0858-8000-1993",
  whatsappHref: "https://wa.me/6285880001993",
  fullAddress:
    "Kedung Sentul RT 1 RW 4, Bujel, Kec. Mojoroto, Kota Kediri, Jawa Timur 64119",
  addressLines: [
    "Kedung Sentul RT 1 RW 4, Bujel,",
    "Kec. Mojoroto, Kota Kediri,",
    "Jawa Timur 64119",
  ] as const,
  googleMapsHref:
    "https://www.google.com/maps/search/?api=1&query=Kedung+Sentul+RT+1+RW+4+Bujel+Mojoroto+Kota+Kediri+Jawa+Timur+64119",
  location: {
    id: "Kedung Sentul RT 1 RW 4, Bujel, Mojoroto, Kota Kediri",
    en: "Kedung Sentul RT 1 RW 4, Bujel, Mojoroto, Kediri, East Java",
    placeholder: false,
  },
  hours: {
    id: "Setiap hari, 05:00 - 20:00 WIB (slot subuh tersedia)",
    en: "Daily, 05:00 - 20:00 WIB (early morning slots open)",
    placeholder: true,
  },
  hero: {
    imageSrc: "/images/hero-atelier.jpg",
    imageAltId: "Potret editorial pengantin dengan kulit bercahaya dan sentuhan bibir merah berry hangat",
    imageAltEn: "Editorial bridal portrait with luminous skin and warm berry-crimson lip finish",
    placeholder: true,
  },
  about: {
    imageSrc: "/images/about-atelier.jpg",
    imageAltId: "Meja rias atelier Make Up by Nicha dengan pencahayaan lembut dan peralatan steril",
    imageAltEn: "Make Up by Nicha atelier vanity table with soft daylight and sanitized brushes",
    hygieneItems: [
      {
        titleId: "Sterilisasi Kuas & Spatula",
        titleEn: "Brush & Spatula Sanitation",
        bodyId: "Setiap kuas dibersihkan dengan cairan disinfektan medis dan UV sanitizer sebelum sesi berikutnya.",
        bodyEn: "Every brush set is cleaned with cosmetic-grade disinfectant and UV sanitation between clients.",
      },
      {
        titleId: "Persiapan Kulit Terukur",
        titleEn: "Targeted Skin Prep",
        bodyId: "Hidrasi berlapis disesuaikan kondisi kulit berminyak, kering, atau sensitif berdasarkan catatan pra-sesi.",
        bodyEn: "Layered hydration adapts to oily, dry, or reactive skin based on your pre-booking notes.",
      },
      {
        titleId: "Ketepatan Blok Waktu",
        titleEn: "Dedicated Time Blocks",
        bodyId: "Setiap pemesanan mendapat jeda buffer agar Nicha tidak terburu-buru antar klien.",
        bodyEn: "Each booking includes a preparation buffer so sessions never overlap or rush.",
      },
    ],
    placeholder: true,
  },
  ritualFrames: [
    {
      id: "ritual-hygiene",
      imageSrc: "/images/ritual-hygiene.jpg",
      altId: "Kuas makeup bersih tersusun di atas kain linen beige hangat",
      altEn: "Sanitized makeup brushes arranged on warm beige linen",
      titleId: "Alat Steril Setiap Sesi",
      titleEn: "Sanitized Tools Per Client",
      bodyId: "Set kuas khusus satu klien dan aplikator sekali pakai menjaga kenyamanan kulit sensitif.",
      bodyEn: "Dedicated brush sets and single-use applicators protect sensitive skin.",
      placeholder: true,
    },
    {
      id: "ritual-kit",
      imageSrc: "/images/ritual-kit.jpg",
      altId: "Palet perona pipi rose-beige dan lipstik crimson di meja studio",
      altEn: "Rose-beige blush palettes and crimson lipsticks on studio tray",
      titleId: "Studio atau Home Service",
      titleEn: "Studio or Home Service",
      bodyId: "Pilih datang ke atelier yang tenang atau layanan ke lokasi Anda dengan jeda perjalanan otomatis.",
      bodyEn: "Book at the calm studio or request on-location service with automatic travel buffer.",
      placeholder: true,
    },
    {
      id: "ritual-consultation",
      imageSrc: "/images/ritual-consultation.jpg",
      altId: "Konsultasi referensi look dan uji tone kulit di bawah cahaya alami",
      altEn: "Look reference consultation and skin tone matching in natural daylight",
      titleId: "Foto Referensi & Catatan Kulit",
      titleEn: "Reference Upload & Skin Notes",
      bodyId: "Lampirkan hingga tiga foto inspirasi saat checkout agar arah warna selaras sejak menit pertama.",
      bodyEn: "Attach up to three inspiration photos at checkout so shade direction starts aligned.",
      placeholder: true,
    },
  ],
} as const;
