export type HeroMosaicTile = {
  id: string;
  imageSrc: string;
  titleId: string;
  titleEn: string;
  altId: string;
  altEn: string;
  href: string;
  gridClass: string;
  critical?: boolean;
};

// Exact 7-tile staggered 3-row Noho mosaic composition in a 4-column desktop grid
export const heroMosaicTiles: HeroMosaicTile[] = [
  {
    id: "mosaic-engagement",
    imageSrc: "/images/Engagement.JPG",
    titleId: "Lamaran",
    titleEn: "Engagement",
    altId: "Riasan lamaran lembut berdimensi natural untuk kebaya champagne",
    altEn: "Soft sculpted engagement makeup paired with champagne lace kebaya",
    href: "/lookbook/dewy-silk-bridal",
    gridClass: "lg:col-start-1 lg:row-start-1",
    critical: true,
  },
  {
    id: "mosaic-graduation",
    imageSrc: "/images/GRADUATION.JPG",
    titleId: "Wisuda",
    titleEn: "Graduation",
    altId: "Riasan wisuda bernuansa peach-rose segar dengan kompleksi tahan lama",
    altEn: "Fresh peach-rose graduation makeup with long-wear breathable skin finish",
    href: "/lookbook/morning-linen-graduation",
    gridClass: "lg:col-start-2 lg:row-start-1",
    critical: true,
  },
  {
    id: "mosaic-gradu-family",
    imageSrc: "/images/Gradu Family .JPG",
    titleId: "Keluarga Wisuda",
    titleEn: "Gradu Family",
    altId: "Riasan elegan untuk ibu dan keluarga pada acara wisuda",
    altEn: "Refined family and mother graduation makeup tailored for natural warmth",
    href: "/lookbook/morning-linen-graduation",
    gridClass: "lg:col-start-2 lg:row-start-2",
  },
  {
    id: "mosaic-hero-atelier",
    imageSrc: "/images/hero-atelier.jpg",
    titleId: "Bridal Atelier",
    titleEn: "Bridal Atelier",
    altId: "Potret bridal atelier dengan kulit bercahaya dan bibir merah berry hangat",
    altEn: "Editorial bridal atelier portrait with luminous skin and warm berry lip",
    href: "/lookbook/crimson-velvet-editorial",
    gridClass: "lg:col-start-3 lg:row-start-2",
  },
  {
    id: "mosaic-prom-party",
    imageSrc: "/images/Prom_Party.JPG",
    titleId: "Prom & Party",
    titleEn: "Prom & Party",
    altId: "Riasan malam prom dan pesta bernuansa rosewood glam",
    altEn: "Evening prom and party makeup look in warm rosewood glam finish",
    href: "/lookbook/rosewood-soft-glam",
    gridClass: "lg:col-start-4 lg:row-start-2",
  },
  {
    id: "mosaic-sweet17",
    imageSrc: "/images/Sweet17.JPG",
    titleId: "Sweet 17",
    titleEn: "Sweet 17",
    altId: "Riasan manis ulang tahun Sweet Seventeen dengan perona pipi blush lembut",
    altEn: "Youthful Sweet Seventeen celebration look with delicate blush radiance",
    href: "/lookbook/rosewood-soft-glam",
    gridClass: "lg:col-start-1 lg:row-start-3",
  },
  {
    id: "mosaic-wedding-guest",
    imageSrc: "/images/Wedding guest.JPG",
    titleId: "Tamu Pernikahan",
    titleEn: "Wedding Guest",
    altId: "Riasan tamu pernikahan bertekstur satin lembut untuk kebaya klasik",
    altEn: "Soft satin wedding guest makeup harmonious with traditional kebaya",
    href: "/lookbook/dewy-silk-bridal",
    gridClass: "lg:col-start-2 lg:row-start-3",
  },
];

export type StyleShowcaseRow = {
  id: string;
  titleId: string;
  titleEn: string;
  vibeTagsId: [string, string, string];
  vibeTagsEn: [string, string, string];
  href: string;
  leftImage: { src: string; altId: string; altEn: string };
  rightImage: { src: string; altId: string; altEn: string };
  avatars: string[];
};

export const styleShowcaseRows: StyleShowcaseRow[] = [
  {
    id: "style-bridal",
    titleId: "Bridal Atelier",
    titleEn: "Bridal Atelier",
    vibeTagsId: ["Bercahaya", "Tahan 14 Jam", "Halus"],
    vibeTagsEn: ["Luminous", "14h Wear", "True Skin"],
    href: "/lookbook/dewy-silk-bridal",
    leftImage: {
      src: "/images/look-bridal-silk.jpg",
      altId: "Riasan pengantin Dewy Silk Bridal",
      altEn: "Dewy Silk Bridal finish",
    },
    rightImage: {
      src: "/images/hero-atelier.jpg",
      altId: "Potret bridal studio Make Up by Nicha",
      altEn: "Bridal studio portrait by Nicha",
    },
    avatars: [
      "/images/look-bridal-silk.jpg",
      "/images/hero-atelier.jpg",
      "/images/Engagement.JPG",
    ],
  },
  {
    id: "style-engagement",
    titleId: "Engagement & Lamaran",
    titleEn: "Engagement & Pre-Wed",
    vibeTagsId: ["Romantis", "Lembut", "Terdefinisi"],
    vibeTagsEn: ["Romantic", "Soft Sculpt", "Timeless"],
    href: "/lookbook/dewy-silk-bridal",
    leftImage: {
      src: "/images/Engagement.JPG",
      altId: "Riasan lamaran berdimensi lembut",
      altEn: "Softly sculpted engagement look",
    },
    rightImage: {
      src: "/images/Wedding guest.JPG",
      altId: "Riasan kebaya tamu & keluarga lamaran",
      altEn: "Soft kebaya occasion makeup",
    },
    avatars: [
      "/images/Engagement.JPG",
      "/images/Wedding guest.JPG",
    ],
  },
  {
    id: "style-graduation",
    titleId: "Graduation & Family",
    titleEn: "Graduation & Family",
    vibeTagsId: ["Ringan", "Slot Subuh", "Anti Kilap"],
    vibeTagsEn: ["Weightless", "Dawn Slots", "Camera Ready"],
    href: "/lookbook/morning-linen-graduation",
    leftImage: {
      src: "/images/GRADUATION.JPG",
      altId: "Riasan wisuda pagi bernuansa peach-beige",
      altEn: "Morning graduation complexion",
    },
    rightImage: {
      src: "/images/Gradu Family .JPG",
      altId: "Riasan keluarga wisuda elegan",
      altEn: "Elegant family graduation look",
    },
    avatars: [
      "/images/GRADUATION.JPG",
      "/images/Gradu Family .JPG",
      "/images/look-morning-grad.jpg",
    ],
  },
  {
    id: "style-prom-sweet17",
    titleId: "Prom & Sweet 17",
    titleEn: "Prom & Sweet 17",
    vibeTagsId: ["Segar", "Blush Hangat", "Dewy"],
    vibeTagsEn: ["Fresh", "Warm Blush", "Dewy Glow"],
    href: "/lookbook/rosewood-soft-glam",
    leftImage: {
      src: "/images/Prom_Party.JPG",
      altId: "Riasan pesta malam dan prom",
      altEn: "Prom evening makeup finish",
    },
    rightImage: {
      src: "/images/Sweet17.JPG",
      altId: "Riasan ulang tahun Sweet Seventeen",
      altEn: "Sweet Seventeen blush look",
    },
    avatars: [
      "/images/Prom_Party.JPG",
      "/images/Sweet17.JPG",
      "/images/look-rosewood-glam.jpg",
    ],
  },
  {
    id: "style-guest",
    titleId: "Wedding Guest & Party",
    titleEn: "Wedding Guest & Party",
    vibeTagsId: ["Hangat", "Kebaya Ready", "Natural"],
    vibeTagsEn: ["Warm Glow", "Kebaya Ready", "Balanced"],
    href: "/lookbook/rosewood-soft-glam",
    leftImage: {
      src: "/images/Wedding guest.JPG",
      altId: "Riasan tamu pernikahan kebaya klasik",
      altEn: "Wedding guest kebaya makeup look",
    },
    rightImage: {
      src: "/images/look-rosewood-glam.jpg",
      altId: "Riasan soft glam bernuansa rosewood",
      altEn: "Rosewood soft glam finish",
    },
    avatars: [
      "/images/Wedding guest.JPG",
      "/images/look-rosewood-glam.jpg",
      "/images/Engagement.JPG",
    ],
  },
  {
    id: "style-editorial",
    titleId: "Editorial Crimson",
    titleEn: "Editorial Crimson",
    vibeTagsId: ["Presisi", "Velvet Lip", "Studio Flash"],
    vibeTagsEn: ["High Precision", "Velvet Lip", "Editorial"],
    href: "/lookbook/crimson-velvet-editorial",
    leftImage: {
      src: "/images/look-crimson-editorial.jpg",
      altId: "Riasan editorial bibir velvet crimson",
      altEn: "Crimson velvet editorial portrait",
    },
    rightImage: {
      src: "/images/ritual-kit.jpg",
      altId: "Palet perona pipi rose-beige dan lipstik crimson",
      altEn: "Rose-beige compact and crimson lip pigments",
    },
    avatars: [
      "/images/look-crimson-editorial.jpg",
      "/images/look-rosewood-glam.jpg",
    ],
  },
];
