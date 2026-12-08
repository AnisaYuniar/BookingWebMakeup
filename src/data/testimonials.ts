export type TestimonialData = {
  id: string;
  headlineId: string;
  headlineEn: string;
  quoteId: string;
  quoteEn: string;
  clientName: string;
  occasionId: string;
  occasionEn: string;
  dateId: string;
  dateEn: string;
  year: number;
  avatarSrc: string;
  toneIndex: 0 | 1 | 2 | 3 | 4;
  placeholder: boolean;
};

export const testimonials: TestimonialData[] = [
  {
    id: "test-1",
    headlineId: "Tepat menit sejak pukul 05:00 WIB tanpa panik",
    headlineEn: "Right on the minute from 05:00 AM with zero rush",
    quoteId:
      "Jadwal subuh di hari lamaran berjalan tenang dan terukur. Kompleksinya menyatu halus seperti kulit asli dan tetap segar sampai seluruh sesi foto keluarga selesai sore hari.",
    quoteEn:
      "My 05:00 AM engagement call time ran calmly to the minute. The complexion blended like second skin and held cleanly through every outdoor family portrait.",
    clientName: "Nadia Kusuma",
    occasionId: "Engagement/Pre wedding",
    occasionEn: "Engagement/Pre wedding",
    dateId: "14 Nov 2026",
    dateEn: "Nov 14, 2026",
    year: 2026,
    avatarSrc: "/images/avatar-1.jpg",
    toneIndex: 0,
    placeholder: false,
  },
  {
    id: "test-2",
    headlineId: "Ringan dipakai wisuda dari pagi hingga sesi taman",
    headlineEn: "Weightless graduation base from morning hall to garden photos",
    quoteId:
      "Riasan wisuda terasa sangat ringan di kulit dan sama sekali tidak bergeser atau oksidasi meski berpindah dari aula ber-AC ke sesi foto luar ruang yang terik.",
    quoteEn:
      "The graduation look felt weightless on my skin with zero oxidation even when moving from air-conditioned auditoriums into warm afternoon sunlight.",
    clientName: "Tari Prameswari",
    occasionId: "Graduation",
    occasionEn: "Graduation",
    dateId: "28 Okt 2026",
    dateEn: "Oct 28, 2026",
    year: 2026,
    avatarSrc: "/images/avatar-3.jpg",
    toneIndex: 1,
    placeholder: false,
  },
  {
    id: "test-3",
    headlineId: "Satu jadwal rapi untuk saya dan dua saudara sekaligus",
    headlineEn: "One clear time block for me and two family seats together",
    quoteId:
      "Bisa menggabungkan paket Wedding Guest dan Add-on Hairdo untuk tiga orang dalam satu tanggal menghemat banyak waktu. Referensi warna rosewood yang saya kirim dibaca sangat detail oleh Nicha.",
    quoteEn:
      "Combining Wedding Guest packages with Hairdo add-ons for three seats on one date saved so much coordination. Nicha matched our rosewood palette references closely.",
    clientName: "Clarissa Tan",
    occasionId: "Wedding Guest",
    occasionEn: "Wedding Guest",
    dateId: "19 Sep 2026",
    dateEn: "Sep 19, 2026",
    year: 2026,
    avatarSrc: "/images/avatar-2.jpg",
    toneIndex: 2,
    placeholder: false,
  },
  {
    id: "test-4",
    headlineId: "Blush lembut Sweet Seventeen yang tetap natural di flash",
    headlineEn: "Soft Sweet Seventeen blush glow that holds under flash",
    quoteId:
      "Takut riasan ulang tahun terlihat terlalu tebal, tetapi Nicha benar-benar menjaga tekstur kulit tetap segar dan manis. Semua foto malam hasilnya bersih tanpa kilap berlebih.",
    quoteEn:
      "I worried birthday makeup might feel heavy, yet Nicha kept my skin fresh and luminous. Every evening flash photo turned out balanced with zero harsh shine.",
    clientName: "Alya Maharani",
    occasionId: "Sweet Seventeen",
    occasionEn: "Sweet Seventeen",
    dateId: "04 Agu 2026",
    dateEn: "Aug 04, 2026",
    year: 2026,
    avatarSrc: "/images/Sweet17.JPG",
    toneIndex: 3,
    placeholder: false,
  },
  {
    id: "test-5",
    headlineId: "Alat steril, skin prep teliti, dan tahan sampai acara selesai",
    headlineEn: "Sanitized tools, thoughtful skin prep, and all-night wear",
    quoteId:
      "Kulit saya cukup sensitif, jadi perhatian Nicha pada kebersihan kuas dan hidrasi sebelum base benar-benar terasa bedanya. Riasan prom tetap rapi sampai tengah malam.",
    quoteEn:
      "My skin reacts easily, so Nicha's brush sanitation and layered hydration prep made all the difference. My prom makeup stayed crisp past midnight.",
    clientName: "Keisha Rahma",
    occasionId: "Prom or Party",
    occasionEn: "Prom or Party",
    dateId: "22 Jul 2026",
    dateEn: "Jul 22, 2026",
    year: 2026,
    avatarSrc: "/images/Wedding guest.JPG",
    toneIndex: 4,
    placeholder: false,
  },
];
