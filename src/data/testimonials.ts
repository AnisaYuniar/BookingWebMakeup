export type TestimonialData = {
  id: string;
  quoteId: string;
  quoteEn: string;
  clientName: string;
  occasionId: string;
  occasionEn: string;
  year: number;
  avatarSrc: string;
  placeholder: boolean;
};

export const testimonials: TestimonialData[] = [
  {
    id: "test-1",
    quoteId:
      "Jadwal subuh di hari akad berjalan tepat menit tanpa panik. Kompleksinya tetap halus sampai acara selesai malam hari.",
    quoteEn:
      "My 05:00 AM wedding call time ran to the minute without rush. The skin finish held cleanly through the evening reception.",
    clientName: "Nadia Kusuma",
    occasionId: "Bridal Atelier Signature",
    occasionEn: "Bridal Atelier Signature",
    year: 2026,
    avatarSrc: "/images/avatar-1.jpg",
    placeholder: true,
  },
  {
    id: "test-2",
    quoteId:
      "Bisa pesan paket untuk saya dan dua saudara dalam satu tanggal. Foto referensi yang saya unggah dibaca detail oleh Nicha.",
    quoteEn:
      "Booking three seats under one ceremony date saved so much back-and-forth. Nicha matched my uploaded look references closely.",
    clientName: "Clarissa Tan",
    occasionId: "Bridesmaid & Evening Glam",
    occasionEn: "Bridesmaid & Evening Glam",
    year: 2026,
    avatarSrc: "/images/avatar-2.jpg",
    placeholder: true,
  },
  {
    id: "test-3",
    quoteId:
      "Riasan wisuda terasa sangat ringan di kulit dan tidak bergeser meski berpindah dari ruang ber-AC ke sesi foto taman.",
    quoteEn:
      "The graduation look felt weightless and stayed even when moving from air-conditioned halls into outdoor afternoon light.",
    clientName: "Tari Prameswari",
    occasionId: "Graduation Soft Radiance",
    occasionEn: "Graduation Soft Radiance",
    year: 2026,
    avatarSrc: "/images/avatar-3.jpg",
    placeholder: true,
  },
];
