import type { Locale } from "@/lib/format";

export type Dictionary = {
  brand: {
    name: string;
    tagline: string;
  };
  nav: {
    home: string;
    lookbook: string;
    packages: string;
    about: string;
    track: string;
    cart: string;
    menu: string;
    closeMenu: string;
    skipToContent: string;
    switchThemeToDark: string;
    switchThemeToLight: string;
  };
  cta: {
    bookSession: string;
    exploreLookbook: string;
    viewPackages: string;
    addToCart: string;
    openCart: string;
    proceedBooking: string;
    backHome: string;
    nextLook: string;
  };
  hero: {
    eyebrow: string;
    headlineLine1: string;
    headlineLine2: string;
    subtext: string;
    portraitCaption: string;
  };
  lookbookSection: {
    heading: string;
    lead: string;
    allFilter: string;
    hoverLabel: string;
  };
  packagesSection: {
    heading: string;
    lead: string;
    singleDateNote: string;
    durationLabel: string;
    bufferLabel: string;
  };
  ritualSection: {
    eyebrow: string;
    heading: string;
    lead: string;
  };
  testimonialsSection: {
    heading: string;
  };
  footer: {
    eyebrow: string;
    heading: string;
    hoursLabel: string;
    studioLabel: string;
    trackTicketLabel: string;
    colophon: string;
  };
  cart: {
    title: string;
    emptyTitle: string;
    emptyBody: string;
    totalPrice: string;
    totalDuration: string;
    bufferIncluded: string;
    singleSessionNote: string;
    remove: string;
  };
  lookDetail: {
    backToLookbook: string;
    recommendedPackage: string;
    durationMeta: string;
    studioNotesHeading: string;
    skinPrepHeading: string;
  };
  aboutPage: {
    eyebrow: string;
    heading: string;
    intro: string;
    hygieneHeading: string;
    studioHeading: string;
    hoursHeading: string;
  };
  bookShell: {
    heading: string;
    lead: string;
    cartSummaryHeading: string;
    noItemsBody: string;
    phaseNotice: string;
  };
  trackShell: {
    heading: string;
    lead: string;
    ticketPlaceholder: string;
    checkButton: string;
    phaseNotice: string;
  };
  notFound: {
    eyebrow: string;
    heading: string;
    body: string;
  };
  categories: {
    BRIDAL: string;
    GRADUATION: string;
    EDITORIAL: string;
    PARTY: string;
  };
};

export const dictionaries: Record<Locale, Dictionary> = {
  id: {
    brand: {
      name: "Make Up by Nicha",
      tagline: "Atelier Tata Rias & Reservasi Jadwal",
    },
    nav: {
      home: "Beranda",
      lookbook: "Lookbook",
      packages: "Paket",
      about: "Atelier",
      track: "Lacak Tiket",
      cart: "Keranjang",
      menu: "Menu",
      closeMenu: "Tutup",
      skipToContent: "Lewati ke konten",
      switchThemeToDark: "Aktifkan mode gelap",
      switchThemeToLight: "Aktifkan mode terang",
    },
    cta: {
      bookSession: "Reservasi Jadwal",
      exploreLookbook: "Lihat Lookbook",
      viewPackages: "Semua Paket",
      addToCart: "Tambah ke Keranjang",
      openCart: "Buka Keranjang",
      proceedBooking: "Lanjut ke Reservasi",
      backHome: "Kembali ke Beranda",
      nextLook: "Look Berikutnya",
    },
    hero: {
      eyebrow: "ATELIER & STUDIO",
      headlineLine1: "Riasan terukur",
      headlineLine2: "di jam pasti Anda.",
      subtext:
        "Paket harga tetap, durasi transparan, dan jadwal eksklusif satu sesi bersama Nicha.",
      portraitCaption: "Bridal & Editorial Studio, Jakarta",
    },
    lookbookSection: {
      heading: "Arsip Lookbook",
      lead: "Pilih karakter riasan dari hasil kerja atelier, lengkap dengan durasi pengerjaan dan paket terkait.",
      allFilter: "Semua",
      hoverLabel: "Lihat",
    },
    packagesSection: {
      heading: "Paket & Durasi Terukur",
      lead: "Gabungkan beberapa paket untuk satu tanggal acara. Sistem menghitung total menit pengerjaan beserta jeda persiapan.",
      singleDateNote: "Satu jadwal berlaku untuk satu tanggal acara di Studio atau Home Service.",
      durationLabel: "Durasi",
      bufferLabel: "Jeda persiapan",
    },
    ritualSection: {
      eyebrow: "RITUAL RESERVASI",
      heading: "Tenang sebelum hari acara",
      lead: "Setiap sesi dimulai dari standar kebersihan alat, konsultasi kulit, foto referensi, hingga kunci jam yang pasti.",
    },
    testimonialsSection: {
      heading: "Catatan Klien",
    },
    footer: {
      eyebrow: "SIAP UNTUK TANGGAL ANDA",
      heading: "Kunci jam sesi Anda hari ini.",
      hoursLabel: "Jam Operasional",
      studioLabel: "Lokasi Studio",
      trackTicketLabel: "Sudah punya tiket?",
      colophon: "Make Up by Nicha. Dibangun untuk transparansi jadwal dan ketenangan persiapan.",
    },
    cart: {
      title: "Keranjang Sesi",
      emptyTitle: "Belum ada paket dipilih",
      emptyBody: "Pilih satu atau beberapa paket rias untuk satu tanggal acara yang sama.",
      totalPrice: "Total Biaya",
      totalDuration: "Estimasi Pengerjaan",
      bufferIncluded: "Termasuk jeda persiapan sesi",
      singleSessionNote: "Semua paket di keranjang akan dikunci dalam satu blok jam berturut-turut.",
      remove: "Hapus",
    },
    lookDetail: {
      backToLookbook: "Kembali ke Lookbook",
      recommendedPackage: "Paket Terkait",
      durationMeta: "Estimasi Durasi",
      studioNotesHeading: "Pendekatan Warna & Tekstur",
      skinPrepHeading: "Persiapan Kulit & Ketahanan",
    },
    aboutPage: {
      eyebrow: "TENTANG ATELIER",
      heading: "Riasan yang menghormati struktur wajah dan cahaya asli.",
      intro:
        "Make Up by Nicha dikelola langsung oleh satu makeup artist utama agar setiap klien menerima perhatian penuh, jadwal tanpa tumpang tindih, dan transparansi biaya sejak awal.",
      hygieneHeading: "Standar Kebersihan & Persiapan",
      studioHeading: "Layanan Studio & Home Service",
      hoursHeading: "Jam Layanan Harian",
    },
    bookShell: {
      heading: "Alur Reservasi & Slot Waktu",
      lead: "Ringkasan paket pilihan Anda sudah tersimpan. Modul pemilihan jam dinamis dan unggah bukti transfer aktif pada Track B.",
      cartSummaryHeading: "Paket di Keranjang",
      noItemsBody: "Tambahkan minimal satu paket dari halaman Paket sebelum mengunci jadwal.",
      phaseNotice: "Status Rute: Shell Track B siap terhubung ke PostgreSQL SlotHold.",
    },
    trackShell: {
      heading: "Lacak Tiket Booking",
      lead: "Masukkan kode tiket reservasi Anda untuk memantau status verifikasi pembayaran admin atau mengunggah ulang bukti transfer.",
      ticketPlaceholder: "Contoh: NCHA-842910",
      checkButton: "Periksa Tiket",
      phaseNotice: "Status Rute: Shell Track B siap terhubung ke antrean verifikasi Admin.",
    },
    notFound: {
      eyebrow: "HALAMAN TIDAK DITEMUKAN",
      heading: "Halaman ini belum tercatat di buku atelier.",
      body: "Periksa kembali alamat URL atau kembali ke beranda untuk melihat Lookbook dan paket rias.",
    },
    categories: {
      BRIDAL: "Bridal",
      GRADUATION: "Wisuda",
      EDITORIAL: "Editorial",
      PARTY: "Pesta & Pendamping",
    },
  },
  en: {
    brand: {
      name: "Make Up by Nicha",
      tagline: "Makeup Atelier & Time-Slot Booking",
    },
    nav: {
      home: "Home",
      lookbook: "Lookbook",
      packages: "Packages",
      about: "Atelier",
      track: "Track Ticket",
      cart: "Cart",
      menu: "Menu",
      closeMenu: "Close",
      skipToContent: "Skip to content",
      switchThemeToDark: "Switch to dark theme",
      switchThemeToLight: "Switch to light theme",
    },
    cta: {
      bookSession: "Book Session",
      exploreLookbook: "Explore Lookbook",
      viewPackages: "All Packages",
      addToCart: "Add to Cart",
      openCart: "Open Cart",
      proceedBooking: "Continue to Booking",
      backHome: "Back to Home",
      nextLook: "Next Look",
    },
    hero: {
      eyebrow: "ATELIER & STUDIO",
      headlineLine1: "Artistry framed",
      headlineLine2: "around your hour.",
      subtext:
        "Fixed package rates, clear session durations, and single-date slot locking directly with Nicha.",
      portraitCaption: "Bridal & Editorial Studio, Jakarta",
    },
    lookbookSection: {
      heading: "Lookbook Archive",
      lead: "Browse finished atelier looks by mood and finish, paired directly with duration and package options.",
      allFilter: "All",
      hoverLabel: "View",
    },
    packagesSection: {
      heading: "Measured Packages & Timing",
      lead: "Combine multiple packages for a single event date. Total session time and prep buffer update automatically.",
      singleDateNote: "Each booking locks one continuous time window at the Studio or via Home Service.",
      durationLabel: "Duration",
      bufferLabel: "Prep buffer",
    },
    ritualSection: {
      eyebrow: "BOOKING RITUAL",
      heading: "Calm preparation before the event",
      lead: "Every appointment covers brush sanitation, skin prep notes, reference imagery, and a verified time slot.",
    },
    testimonialsSection: {
      heading: "Client Notes",
    },
    footer: {
      eyebrow: "READY WHEN YOUR DATE IS",
      heading: "Reserve your session hour today.",
      hoursLabel: "Atelier Hours",
      studioLabel: "Studio Location",
      trackTicketLabel: "Already have a ticket?",
      colophon: "Make Up by Nicha. Built for schedule clarity and unhurried preparation.",
    },
    cart: {
      title: "Session Cart",
      emptyTitle: "No packages selected yet",
      emptyBody: "Add one or more makeup packages for the same event date.",
      totalPrice: "Total Amount",
      totalDuration: "Estimated Session",
      bufferIncluded: "Includes preparation buffer",
      singleSessionNote: "All selected packages will reserve one consecutive time block.",
      remove: "Remove",
    },
    lookDetail: {
      backToLookbook: "Back to Lookbook",
      recommendedPackage: "Paired Package",
      durationMeta: "Session Estimate",
      studioNotesHeading: "Pigment & Texture Approach",
      skinPrepHeading: "Skin Prep & Wear Notes",
    },
    aboutPage: {
      eyebrow: "ABOUT THE ATELIER",
      heading: "Makeup guided by facial structure and natural light.",
      intro:
        "Make Up by Nicha operates as a single-artist atelier so every client receives unhurried attention, zero double-booking, and transparent package pricing from the start.",
      hygieneHeading: "Hygiene & Prep Standards",
      studioHeading: "Studio & Home Service",
      hoursHeading: "Daily Operating Hours",
    },
    bookShell: {
      heading: "Reservation & Dynamic Time Slots",
      lead: "Your selected packages are saved. Dynamic slot selection and proof upload activate in Track B.",
      cartSummaryHeading: "Selected Packages",
      noItemsBody: "Add at least one package from Packages before locking a time slot.",
      phaseNotice: "Route Status: Track B shell ready for PostgreSQL SlotHold integration.",
    },
    trackShell: {
      heading: "Track Booking Ticket",
      lead: "Enter your booking code to view live admin payment verification status or re-upload transfer proof.",
      ticketPlaceholder: "Example: NCHA-842910",
      checkButton: "Check Ticket",
      phaseNotice: "Route Status: Track B shell ready for Admin verification status sync.",
    },
    notFound: {
      eyebrow: "PAGE NOT FOUND",
      heading: "This entry is not in the atelier ledger.",
      body: "Check the web address or return home to explore the Lookbook and fixed-price packages.",
    },
    categories: {
      BRIDAL: "Bridal",
      GRADUATION: "Graduation",
      EDITORIAL: "Editorial",
      PARTY: "Party & Bridesmaid",
    },
  },
};

export function getDictionary(locale: Locale): Dictionary {
  return locale === "en" ? dictionaries.en : dictionaries.id;
}
