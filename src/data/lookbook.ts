import type { PackageCategory } from "@/data/packages";

export type LookbookItemData = {
  id: string;
  slug: string;
  titleId: string;
  titleEn: string;
  styleTag: PackageCategory;
  summaryId: string;
  summaryEn: string;
  pigmentNotesId: string;
  pigmentNotesEn: string;
  prepNotesId: string;
  prepNotesEn: string;
  durationMinutes: number;
  imageUrl: string;
  imageAltId: string;
  imageAltEn: string;
  packageId: string;
  sortOrder: number;
  placeholder: boolean;
};

export const lookbookItems: LookbookItemData[] = [
  {
    id: "look-01",
    slug: "dewy-silk-bridal",
    titleId: "Dewy Silk Bridal",
    titleEn: "Dewy Silk Bridal",
    styleTag: "SPECIAL_OCCASION",
    summaryId: "Kulit bercahaya lembut dengan rona rosewood hangat dan mata terdefinisi halus.",
    summaryEn: "Luminous silk-skin finish paired with warm rosewood cheeks and softly sculpted eyes.",
    pigmentNotesId: "Lapisan cream blush beige-rose, highlighter mikro tanpa glitter kasar, dan bibir satin terakota muda.",
    pigmentNotesEn: "Layered cream blush in beige-rose, micro-fine skin sheen, and satin muted terracotta lips.",
    prepNotesId: "Kompres hidrasi 10 menit sebelum primer agar garis senyum tetap halus sepanjang resepsi.",
    prepNotesEn: "Ten-minute hydration compress before primer keeps smile lines supple through the reception.",
    durationMinutes: 105,
    imageUrl: "/images/look-bridal-silk.jpg",
    imageAltId: "Hasil riasan Dewy Silk Bridal dengan kulit bercahaya dan rona rosewood",
    imageAltEn: "Dewy Silk Bridal makeup look with luminous skin and rosewood tone",
    packageId: "pkg-engagement-prewed",
    sortOrder: 1,
    placeholder: true,
  },
  {
    id: "look-02",
    slug: "rosewood-soft-glam",
    titleId: "Rosewood Soft Glam",
    titleEn: "Rosewood Soft Glam",
    styleTag: "SPECIAL_OCCASION",
    summaryId: "Keseimbangan pipi blush hangat, eyeliner tipis memanjang, dan bibir berry lembut.",
    summaryEn: "Balanced warm blush wash, elongated soft-brown liner, and blurred berry lips.",
    pigmentNotesId: "Gradasi eyeshadow warm taupe dengan sentuhan shimmer sampanye di sudut dalam mata.",
    pigmentNotesEn: "Warm taupe eye gradient paired with champagne shimmer at the inner corner.",
    prepNotesId: "Setting mist matte halus di area T-zone agar foto malam bebas kilap berlebih.",
    prepNotesEn: "Targeted matte mist on the T-zone prevents unwanted flash glare in evening photos.",
    durationMinutes: 75,
    imageUrl: "/images/look-rosewood-glam.jpg",
    imageAltId: "Hasil riasan Rosewood Soft Glam untuk acara malam dan pendamping pengantin",
    imageAltEn: "Rosewood Soft Glam makeup finish for evening events and bridesmaids",
    packageId: "pkg-prom-party",
    sortOrder: 2,
    placeholder: true,
  },
  {
    id: "look-03",
    slug: "crimson-velvet-editorial",
    titleId: "Crimson Velvet Editorial",
    titleEn: "Crimson Velvet Editorial",
    styleTag: "SPECIAL_OCCASION",
    summaryId: "Kulit satin nyaris polos dikontraskan dengan bibir velvet merah crimson berpigmen pekat.",
    summaryEn: "Barely-there satin complexion anchored by a saturated velvet crimson statement lip.",
    pigmentNotesId: "Alis disikat natural, kelopak mata bersih bernuansa beige hangat, dan garis bibir presisi kuas.",
    pigmentNotesEn: "Feathered natural brows, clean warm-beige lids, and brush-lined crimson velvet lips.",
    prepNotesId: "Eksfoliasi ringan bibir dan balm pelembap sebelum aplikasi pigmen merah pekat.",
    prepNotesEn: "Gentle lip conditioning precedes high-pigment crimson layering for crisp edges.",
    durationMinutes: 90,
    imageUrl: "/images/look-crimson-editorial.jpg",
    imageAltId: "Hasil riasan Crimson Velvet Editorial dengan bibir merah pekat di studio",
    imageAltEn: "Crimson Velvet Editorial makeup look featuring crisp crimson velvet lips",
    packageId: "pkg-sweet-seventeen",
    sortOrder: 3,
    placeholder: true,
  },
  {
    id: "look-04",
    slug: "morning-linen-graduation",
    titleId: "Morning Linen Graduation",
    titleEn: "Morning Linen Graduation",
    styleTag: "REGULAR",
    summaryId: "Kompleksi segar bernuansa peach-beige untuk sesi wisuda pagi dan foto keluarga luar ruang.",
    summaryEn: "Fresh peach-beige complexion designed for early morning graduation ceremonies and outdoor portraits.",
    pigmentNotesId: "Tint foundation tipis berketahanan tinggi dengan perona pipi apricot muda.",
    pigmentNotesEn: "Long-wear sheer skin tint paired with soft apricot-beige blush.",
    prepNotesId: "Formulanya ringan tanpa rasa tebal agar nyaman dipakai dari pukul 06:00 hingga sore.",
    prepNotesEn: "Weightless breathable layering stays comfortable from 06:00 AM through afternoon portraits.",
    durationMinutes: 75,
    imageUrl: "/images/look-morning-grad.jpg",
    imageAltId: "Hasil riasan Morning Linen Graduation bernuansa peach-beige segar",
    imageAltEn: "Morning Linen Graduation makeup look in fresh peach-beige tones",
    packageId: "pkg-graduation",
    sortOrder: 4,
    placeholder: true,
  },
];
