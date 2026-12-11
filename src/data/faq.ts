export type FaqItemData = {
  id: string;
  questionId: string;
  questionEn: string;
  answerId: string;
  answerEn: string;
};

export const faqItems: FaqItemData[] = [
  {
    id: "faq-deposit",
    questionId: "Berapa besar DP untuk mengunci jadwal makeup?",
    questionEn: "How much is the deposit to lock my session?",
    answerId:
      "DP sebesar 50% dari total paket diperlukan untuk mengunci jam sesi pada tanggal acara Anda. DP tidak dapat dikembalikan bila dibatalkan, namun dapat dipindahkan satu kali ke tanggal lain maksimal H-7 sesuai ketersediaan slot studio.",
    answerEn:
      "A 50% deposit of the total package rate locks your continuous time window on your event date. Deposits are non-refundable upon cancellation, but can be transferred once to a new date at least 7 days ahead subject to availability.",
  },
  {
    id: "faq-pricing",
    questionId: "Layanan apa saja yang tersedia dan berapa biayanya?",
    questionEn: "What makeup services do you offer and what are the rates?",
    answerId:
      "Paket Regular Makeup terdiri dari Wedding Guest (Rp 200.000), Gradu Family (Rp 200.000), dan Graduation (Rp 275.000). Paket Special Occasion mencakup Prom or Party (Rp 300.000), Sweet Seventeen (Rp 325.000), serta Engagement/Pre wedding (Rp 400.000), dengan tambahan opsional Hairdo mulai Rp 150.000 dan Softlens Rp 50.000.",
    answerEn:
      "Regular Makeup covers Wedding Guest (Rp 200,000), Gradu Family (Rp 200,000), and Graduation (Rp 275,000). Special Occasion includes Prom or Party (Rp 300,000), Sweet Seventeen (Rp 325,000), and Engagement/Pre wedding (Rp 400,000), plus optional Hairdo starting from Rp 150,000 and Softlens at Rp 50,000.",
  },
  {
    id: "faq-location",
    questionId: "Apakah melayani Home Service atau hanya di studio?",
    questionEn: "Do you offer Home Service or Studio sessions only?",
    answerId:
      "Keduanya tersedia. Anda dapat datang langsung ke Studio Make Up by Nicha di Kedung Sentul, Bujel, Mojoroto, Kota Kediri atau memilih Home Service ke rumah maupun hotel area Kota dan Kabupaten Kediri. Sesi subuh mulai pukul 05:00 WIB tersedia untuk kebutuhan wisuda dan lamaran.",
    answerEn:
      "Both options are available. Visit Make Up by Nicha Studio in Kedung Sentul, Bujel, Mojoroto, Kediri, or request Home Service directly to your residence or hotel across Greater Kediri. Early morning call times from 05:00 WIB are open for graduation and engagement dates.",
  },
  {
    id: "faq-duration-group",
    questionId: "Berapa lama pengerjaan dan bisa booking untuk beberapa orang?",
    questionEn: "How long does each session take and can I book for a group?",
    answerId:
      "Durasi pengerjaan berkisar 60 hingga 105 menit per orang, ditambah jeda persiapan dan sanitasi alat 15 sampai 25 menit. Anda bisa menggabungkan beberapa paket sekaligus di keranjang (misalnya Graduation + Gradu Family) untuk satu blok jadwal berturut-turut.",
    answerEn:
      "Each look takes 60 to 105 minutes plus a 15 to 25 minute brush sanitation and prep buffer. You can combine multiple packages in one cart (such as Graduation + Gradu Family) and the booking system automatically blocks one continuous session window.",
  },
  {
    id: "faq-hair-hijab",
    questionId: "Apakah paket sudah termasuk hairdo, hijab styling, atau softlens?",
    questionEn: "Are hairdo, hijab styling, or contact lenses included?",
    answerId:
      "Harga paket inti berfokus pada persiapan kulit dan tata rias wajah penuh. Hairdo (mulai Rp 150.000) dan Softlens (Rp 50.000) dapat ditambahkan langsung sebagai Add-on di halaman Paket, sedangkan kebutuhan penyesuaian hijab bisa ditulis di catatan reservasi.",
    answerEn:
      "Core package rates cover full skin prep and complexion artistry. Hairdo (starting from Rp 150,000) and Softlens (Rp 50,000) can be added directly as Add-ons on the Packages page, and hijab styling notes can be included in your booking brief.",
  },
  {
    id: "faq-skin-prep",
    questionId: "Apa yang perlu disiapkan sebelum sesi makeup dimulai?",
    questionEn: "How should I prepare my skin before my appointment?",
    answerId:
      "Datang dengan wajah bersih tanpa riasan dan hindari eksfoliasi keras atau produk aktif baru 3 hari sebelum hari acara. Seluruh kuas selalu disanitasi sebelum setiap klien, dan formula complexion disesuaikan untuk kulit berminyak, kering, berjerawat, maupun sensitif.",
    answerEn:
      "Arrive with clean, hydrated bare skin and avoid strong chemical exfoliation or new active skincare 3 days before your date. Every brush is sanitized between appointments, and formulas are tailored for oily, dry, acne-prone, or sensitive skin.",
  },
  {
    id: "faq-booking-track",
    questionId: "Bagaimana cara reservasi, mengirim referensi, dan melacak jadwal?",
    questionEn: "How do I book, share reference looks, and track my ticket?",
    answerId:
      "Pilih paket dari halaman Paket atau Gallery, tentukan tanggal dan jam di halaman Reserve, lalu sertakan catatan warna kulit atau foto referensi. Anda akan langsung memperoleh kode tiket NCHA yang statusnya dapat dipantau kapan saja melalui halaman Reserve atau My Bookings.",
    answerEn:
      "Select packages from the Packages or Gallery pages, pick your date and start time on Reserve, and include skin notes or reference images. You receive an NCHA ticket code immediately to track confirmation and schedule status anytime under Reserve or My Bookings.",
  },
];
