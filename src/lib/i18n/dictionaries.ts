import type { Locale } from "@/lib/format";
import { trackingId, trackingEn, type TrackingDictionary } from "./tracking";

import { bookingScheduleId, bookingScheduleEn, type BookingScheduleDictionary } from "./booking-schedule";

export type Dictionary = {
  bookingSchedule: BookingScheduleDictionary;
  tracking: TrackingDictionary;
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
    login: string;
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
    dragHint: string;
    dragCursor: string;
    closeLabel: string;
    artistLabel: string;
    packageLabel: string;
    priceLabel: string;
    durationLabel: string;
    bookPackageCta: string;
    allPackagesCta: string;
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
  ethosSection: {
    eyebrow: string;
    statement: string;
    quoteLines: [
      [string, string],
      [string, string],
      [string, string],
      [string, string],
    ];
    ctaLabel: string;
  };
  styleDirectory: {
    leftColumn: string;
    centerColumn: string;
    rightColumn: string;
    viewStyle: string;
  };
  artistSpotlight: {
    roleLabel: string;
    brandLabel: string;
    specialties: string[];
    artistName: string;
    bio: string;
    quote: string;
    portraitAlt: string;
  };
  testimonialsSection: {
    heading: string;
    ctaLabel: string;
  };
  faqSection: {
    headingLine1: string;
    headingLine2: string;
    ariaLabel: string;
  };
  footer: {
    pagesLabel: string;
    servicesLabel: string;
    contactLabel: string;
    galleryLabel: string;
    artistLabel: string;
    findMeLabel: string;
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
    aboutCurtainLabel: string;
    artistBio: string;
    pullQuote: string;
    reachMeHeading: string;
    whatsappLabel: string;
    instagramLabel: string;
    emailLabel: string;
  };
  findMePage: {
    heading: string;
    lead: string;
    openStatus: string;
    getDirections: string;
    copyAddress: string;
    copiedLabel: string;
    byCarLabel: string;
    byCarBody: string;
    byCarPills: string[];
    byTrainLabel: string;
    byTrainBody: string;
    byTrainPills: string[];
    homeServiceLabel: string;
    homeServiceBody: string;
    homeServicePills: string[];
    hoursStrip: string;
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
  loginPage: {
    eyebrow: string;
    heading: string;
    lead: string;
    signInTab: string;
    registerTab: string;
    nameLabel: string;
    phoneLabel: string;
    emailLabel: string;
    passwordLabel: string;
    submitSignIn: string;
    submitRegister: string;
    signOut: string;
    signedInHeading: string;
    bookingsHeading: string;
    noBookings: string;
    signInHeading: string;
    registerHeading: string;
    signInSubtitle: string;
    registerSubtitle: string;
    helloTitle: string;
    helloBody: string;
    welcomeTitle: string;
    welcomeBody: string;
    redirectingLabel: string;
  };
  notFound: {
    eyebrow: string;
    heading: string;
    body: string;
  };
  categories: {
    REGULAR: string;
    SPECIAL_OCCASION: string;
    ADD_ON: string;
  };
};

export const dictionaries: Record<Locale, Dictionary> = {
  id: {
    tracking: trackingId,
    bookingSchedule: bookingScheduleId,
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
      login: "Masuk / Daftar",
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
      portraitCaption: "Bridal & Editorial Studio, Kediri",
    },
    lookbookSection: {
      heading: "Arsip Lookbook",
      lead: "Pilih karakter riasan dari hasil kerja atelier, lengkap dengan durasi pengerjaan dan paket terkait.",
      allFilter: "Semua",
      hoverLabel: "Lihat",
      dragHint: "Geser atau scroll untuk menjelajah",
      dragCursor: "GESER",
      closeLabel: "TUTUP",
      artistLabel: "ARTIS",
      packageLabel: "PAKET",
      priceLabel: "HARGA",
      durationLabel: "DURASI",
      bookPackageCta: "RESERVASI PAKET INI",
      allPackagesCta: "SEMUA PAKET",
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
    ethosSection: {
      eyebrow: "OUR ETHOS",
      statement:
        "Setiap riasan dirancang dari kulit asli yang bernapas segar, hadir di ketenangan jadwal pasti, untuk karakter wajah Anda.",
      quoteLines: [
        ["Setiap riasan", "dirancang dari"],
        ["kulit asli yang bernapas", "segar,"],
        ["hadir", "di ketenangan jadwal pasti,"],
        ["untuk karakter", "wajah Anda."],
      ],
      ctaLabel: "Reservasi Jadwal",
    },
    styleDirectory: {
      leftColumn: "Karakter",
      centerColumn: "Kategori Riasan Atelier",
      rightColumn: "Galeri",
      viewStyle: "Lihat Gaya",
    },
    artistSpotlight: {
      roleLabel: "MAKEUP ARTIST",
      brandLabel: "NICHA",
      specialties: ["Graduation", "Wedding Guest", "Engagement", "Prom & Party"],
      artistName: "Nicha Elara",
      bio: "Sebagai pendiri sekaligus makeup artist utama Make Up by Nicha, Nicha merancang setiap sesi secara personal untuk menghadirkan kulit halus tahan lama, jadwal tanpa terburu-buru, dan arah warna yang menyatu alami dengan karakter setiap klien.",
      quote:
        "\"Riasan terbaik tidak pernah menyembunyikan diri Anda, melainkan membawa rasa tenang dan percaya diri sejak menit pertama duduk di depan cermin hingga akhir acara.\"",
      portraitAlt: "Potret Nicha Elara, makeup artist dan pendiri Make Up by Nicha",
    },
    testimonialsSection: {
      heading: "Cerita Klien",
      ctaLabel: "Lihat Paket",
    },
    faqSection: {
      headingLine1: "ADA",
      headingLine2: "PERTANYAAN?",
      ariaLabel: "Pertanyaan yang sering diajukan tentang layanan Make Up by Nicha",
    },
    footer: {
      pagesLabel: "Halaman",
      servicesLabel: "Layanan",
      contactLabel: "Kontak",
      galleryLabel: "Galeri",
      artistLabel: "Artis",
      findMeLabel: "Temukan Kami",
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
      aboutCurtainLabel: "TENTANG ARTIS",
      artistBio:
        "Sebagai pendiri dan makeup artist utama Make Up by Nicha, Nicha bekerja dengan pendekatan kulit pertama, kuas steril berstandar medis untuk setiap klien, serta satu blok waktu eksklusif tanpa terburu-buru agar riasan menyatu halus di cahaya nyata maupun kamera.",
      pullQuote:
        "Tidak banyak pekerjaan yang memberi ruang untuk mendampingi momen penting seseorang dari dekat, tetapi bagian terbaiknya adalah mengubah rasa gugup sebelum acara menjadi ketenangan dan percaya diri yang nyata di depan cermin.",
      reachMeHeading: "Reach Me",
      whatsappLabel: "WhatsApp",
      instagramLabel: "Instagram",
      emailLabel: "Email",
    },
    findMePage: {
      heading: "COME FIND US",
      lead: "Terletak tenang di kawasan Kedung Sentul, Bujel, Mojoroto, ruang rias kami dirancang terasa nyaman dan privat tanpa terburu-buru, dari sentuhan persiapan kulit pertama hingga potret terakhir.",
      openStatus: "BUKA SETIAP HARI · 05:00 - 20:00 WIB",
      getDirections: "PETUNJUK ARAH",
      copyAddress: "SALIN ALAMAT",
      copiedLabel: "ALAMAT TERSALIN",
      byCarLabel: "KENDARAAN PRIBADI",
      byCarBody:
        "Sekitar 10 menit dari Alun-Alun Kota Kediri melalui Jembatan Brawijaya menuju arah Mojoroto. Area parkir mobil dan motor tersedia di depan studio.",
      byCarPills: ["ALUN-ALUN KEDIRI · 10 MNT", "JEMBATAN BRAWIJAYA · 7 MNT"],
      byTrainLabel: "DARI STASIUN",
      byTrainBody:
        "Akses mudah sekitar 12 menit berkendara atau ojek online langsung dari Stasiun Kediri menuju Kelurahan Bujel, Mojoroto.",
      byTrainPills: ["STASIUN KEDIRI · 12 MNT"],
      homeServiceLabel: "HOME SERVICE",
      homeServiceBody:
        "Tersedia layanan datang langsung ke rumah atau hotel di area Kota dan Kabupaten Kediri, termasuk jadwal subuh mulai pukul 05:00 WIB.",
      homeServicePills: ["KOTA & KAB. KEDIRI", "SLOT SUBUH 05:00 WIB"],
      hoursStrip: "SEN - MIN 05:00 - 20:00 WIB",
    },
    bookShell: {
      heading: "Pilih Jadwal",
      lead: "Periksa paket, pilih tanggal, jam, dan lokasi, lalu lengkapi data pemesan. Tiket dibuat saat Anda lanjut ke pembayaran.",
      cartSummaryHeading: "Paket di Keranjang",
      noItemsBody: "Tambahkan minimal satu paket rias atau Add-on sebelum mengunci jadwal.",
      phaseNotice: "Setiap jadwal mendapatkan kode tiket unik NCHA untuk verifikasi pembayaran dan riwayat sesi.",
    },
    trackShell: {
      heading: "Lacak Status Tiket",
      lead: "Masukkan kode tiket reservasi Anda untuk memantau status pembuatan jadwal, konfirmasi pembayaran, atau timeline progres dari admin.",
      ticketPlaceholder: "Contoh: NCHA-842910",
      checkButton: "Periksa Tiket",
      phaseNotice: "Masukkan kode tiket yang terbit setelah Anda membuat jadwal di atas.",
    },
    loginPage: {
      eyebrow: "MY BOOKINGS & AKUN KLIEN",
      heading: "Masuk atau daftar untuk memantau jadwal Anda.",
      lead: "Gunakan akun Make Up by Nicha untuk menyinkronkan data diri saat reservasi dan menyimpan daftar tiket sesi Anda.",
      signInTab: "Masuk",
      registerTab: "Daftar Akun",
      nameLabel: "Nama Lengkap",
      phoneLabel: "No. WhatsApp",
      emailLabel: "Email",
      passwordLabel: "Kata Sandi",
      submitSignIn: "Masuk ke Akun",
      submitRegister: "Buat Akun Baru",
      signOut: "Keluar",
      signedInHeading: "Sesi Klien Aktif",
      bookingsHeading: "Tiket Reservasi Anda",
      noBookings: "Belum ada tiket tercatat di sesi ini. Buat jadwal baru di halaman Reserve.",
      signInHeading: "Masuk ke Make Up by Nicha",
      registerHeading: "Buat Akun Baru",
      signInSubtitle: "Gunakan email dan kata sandi akun Anda",
      registerSubtitle: "Lengkapi data diri untuk membuat akun klien",
      helloTitle: "Halo, Sahabat!",
      helloBody: "Daftarkan detail diri Anda dan mulai atur jadwal riasan eksklusif bersama Nicha.",
      welcomeTitle: "Selamat Datang Kembali!",
      welcomeBody: "Untuk tetap terhubung dengan jadwal dan tiket Anda, silakan masuk dengan akun Anda.",
      redirectingLabel: "Mengarahkan ke panel Anda...",
    },
    notFound: {
      eyebrow: "HALAMAN TIDAK DITEMUKAN",
      heading: "Halaman ini belum tercatat di buku atelier.",
      body: "Periksa kembali alamat URL atau kembali ke beranda untuk melihat Lookbook dan paket rias.",
    },
    categories: {
      REGULAR: "Regular Makeup",
      SPECIAL_OCCASION: "Special Occasion Makeup",
      ADD_ON: "Add on",
    },
  },
  en: {
    tracking: trackingEn,
    bookingSchedule: bookingScheduleEn,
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
      login: "Sign In / Register",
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
      portraitCaption: "Bridal & Editorial Studio, Kediri",
    },
    lookbookSection: {
      heading: "Lookbook Archive",
      lead: "Browse finished atelier looks by mood and finish, paired directly with duration and package options.",
      allFilter: "All",
      hoverLabel: "View",
      dragHint: "Drag or scroll to explore",
      dragCursor: "DRAG",
      closeLabel: "CLOSE",
      artistLabel: "ARTIST",
      packageLabel: "PACKAGE",
      priceLabel: "PRICE",
      durationLabel: "DURATION",
      bookPackageCta: "BOOK THIS PACKAGE",
      allPackagesCta: "ALL PACKAGES",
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
    ethosSection: {
      eyebrow: "OUR ETHOS",
      statement:
        "Our artistry is crafted for real breathable skin finish, calm punctual studio hours, and your natural features.",
      quoteLines: [
        ["Our artistry", "is crafted for"],
        ["real breathable skin", "finish,"],
        ["calm", "punctual studio hours, and"],
        ["your natural", "features."],
      ],
      ctaLabel: "Book a Session",
    },
    styleDirectory: {
      leftColumn: "Vibe",
      centerColumn: "Curated Studio Artistry",
      rightColumn: "Lookbook",
      viewStyle: "View Style",
    },
    artistSpotlight: {
      roleLabel: "MAKEUP ARTIST",
      brandLabel: "NICHA",
      specialties: ["Graduation", "Wedding Guest", "Engagement", "Prom & Party"],
      artistName: "Nicha Elara",
      bio: "As the founder and lead makeup artist behind Make Up by Nicha, Nicha approaches every appointment personally with breathable long-wear complexion work, unhurried studio timing, and shade harmony tailored to each client.",
      quote:
        "\"The best makeup never hides who you are; it brings calm preparation and quiet confidence from your first minute in the chair through the final photograph.\"",
      portraitAlt: "Portrait of Nicha Elara, founder and lead makeup artist at Make Up by Nicha",
    },
    testimonialsSection: {
      heading: "Client Stories",
      ctaLabel: "View Packages",
    },
    faqSection: {
      headingLine1: "GOT A",
      headingLine2: "QUESTION?",
      ariaLabel: "Frequently asked questions about Make Up by Nicha services",
    },
    footer: {
      pagesLabel: "Pages",
      servicesLabel: "Services",
      contactLabel: "Contact",
      galleryLabel: "Gallery",
      artistLabel: "Artist",
      findMeLabel: "Find Me",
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
      aboutCurtainLabel: "ABOUT THE ARTIST",
      artistBio:
        "As the founder and lead makeup artist of Make Up by Nicha, Nicha works with a skin-first philosophy, sanitized tools dedicated to every appointment, and unhurried single-client time blocks so every finish holds calmly in daylight and flash.",
      pullQuote:
        "Not many careers let you sit beside people during their most meaningful milestones, yet the best part is turning early morning nerves into quiet confidence that stays with them from the mirror to the final photograph.",
      reachMeHeading: "Reach Me",
      whatsappLabel: "WhatsApp",
      instagramLabel: "Instagram",
      emailLabel: "Email",
    },
    findMePage: {
      heading: "COME FIND US",
      lead: "Tucked quietly in Kedung Sentul, Bujel, Mojoroto, our private studio is crafted to feel calm and personal without rush, from your first minute of skin prep through the final photograph.",
      openStatus: "OPEN DAILY · 05:00 - 20:00 WIB",
      getDirections: "GET DIRECTIONS",
      copyAddress: "COPY ADDRESS",
      copiedLabel: "ADDRESS COPIED",
      byCarLabel: "BY CAR / MOTOR",
      byCarBody:
        "Around 10 minutes from Alun-Alun Kota Kediri across Jembatan Brawijaya toward Mojoroto. Convenient parking is available right by the studio.",
      byCarPills: ["ALUN-ALUN KEDIRI · 10 MIN", "JEMBATAN BRAWIJAYA · 7 MIN"],
      byTrainLabel: "BY TRAIN",
      byTrainBody:
        "About a 12 minute drive or ride-hailing trip directly from Stasiun Kediri to Bujel, Mojoroto.",
      byTrainPills: ["STASIUN KEDIRI · 12 MIN"],
      homeServiceLabel: "HOME SERVICE",
      homeServiceBody:
        "On-location appointments across Kota and Kabupaten Kediri, including early morning call times from 05:00 WIB for graduation and engagement dates.",
      homeServicePills: ["GREATER KEDIRI", "EARLY CALL 05:00 WIB"],
      hoursStrip: "MON - SUN 05:00 - 20:00 WIB",
    },
    bookShell: {
      heading: "Choose a Schedule",
      lead: "Review your packages, choose a date, time, and location, then enter your details. Your ticket is created when you continue to payment.",
      cartSummaryHeading: "Selected Packages",
      noItemsBody: "Add at least one makeup package or add-on before confirming your schedule.",
      phaseNotice: "Each booking issues a unique NCHA ticket code linked to studio verification.",
    },
    trackShell: {
      heading: "Track Ticket Status",
      lead: "Enter your reservation ticket code to view live verification status, schedule details, and booking timeline.",
      ticketPlaceholder: "Example: NCHA-842910",
      checkButton: "Check Ticket",
      phaseNotice: "Enter the ticket code generated right after submitting your schedule above.",
    },
    loginPage: {
      eyebrow: "MY BOOKINGS & CLIENT ACCOUNT",
      heading: "Sign in or register to keep track of your sessions.",
      lead: "Use your Make Up by Nicha account to pre-fill reservation details and view your issued booking tickets.",
      signInTab: "Sign In",
      registerTab: "Register",
      nameLabel: "Full Name",
      phoneLabel: "WhatsApp Number",
      emailLabel: "Email",
      passwordLabel: "Password",
      submitSignIn: "Sign In",
      submitRegister: "Create Account",
      signOut: "Sign Out",
      signedInHeading: "Active Client Session",
      bookingsHeading: "Your Reservation Tickets",
      noBookings: "No tickets found in this session yet. Schedule your session on Reserve.",
      signInHeading: "Sign in to Make Up by Nicha",
      registerHeading: "Create Account",
      signInSubtitle: "Use your registered email and password",
      registerSubtitle: "Enter your details to create a client account",
      helloTitle: "Hello Friend!",
      helloBody: "Enter your personal details and start scheduling calm makeup sessions with Nicha.",
      welcomeTitle: "Welcome Back!",
      welcomeBody: "To keep connected with your bookings and tickets, please sign in with your personal info.",
      redirectingLabel: "Redirecting to your panel...",
    },
    notFound: {
      eyebrow: "PAGE NOT FOUND",
      heading: "This entry is not in the atelier ledger.",
      body: "Check the web address or return home to explore the Lookbook and fixed-price packages.",
    },
    categories: {
      REGULAR: "Regular Makeup",
      SPECIAL_OCCASION: "Special Occasion Makeup",
      ADD_ON: "Add on",
    },
  },
};

export function getDictionary(locale: Locale): Dictionary {
  return locale === "en" ? dictionaries.en : dictionaries.id;
}
