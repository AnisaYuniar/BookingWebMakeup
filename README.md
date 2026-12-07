# BookingWebMakeup

Web app pemesanan jasa makeup profesional untuk **Make Up by Nicha** dengan landing editorial multi-halaman (Track A), arsip lookbook, katalog paket harga tetap IDR, serta fondasi arsitektur antrean jadwal anti *double-booking* untuk Panel User dan Admin (Track B/C).

## Dokumentasi Proyek

- [Product Requirements Document](PRD.md) (`PRD.md`): Lingkup produk, alur user dan admin, arsitektur fullstack, model data relasional, dan kriteria penerimaan MVP.
- [Design DNA & Art Direction](DESIGN.md) (`DESIGN.md`): Sistem token warna Light/Dark (`Make Up by Nicha x Merah-Beige`), tipografi, komposisi editorial terinspirasi **Sonder Tattoo London** dan **Noho**, serta spesifikasi GSAP, Lenis, dan Three.js.
- [Task Breakdown & Milestones](TASK.md) (`TASK.md`): Pemisahan track pembuatan antara Shared Foundation, Landing MPA, Booking & Panel User, serta Panel Admin.
- [Repository Guidelines](AGENTS.md) (`AGENTS.md`): Konvensi penulisan dokumen, struktur repositori, dan prosedur verifikasi perubahan.

## Struktur Repositori

- `src/app/`: Entry point rute `Next.js` App Router (`/` beranda, `/lookbook`, `/lookbook/[slug]`, `/packages`, `/about`, `/book`, `/track`), metadata SEO (`sitemap.ts`, `robots.ts`, `opengraph-image.tsx`, `icon.svg`), font lokal (`fonts.ts`), dan token CSS (`globals.css`).
- `src/components/`: Komponen UI terstruktur di bawah `layout/` (`CornerNav`, `FooterFinale`), `cart/` (`CartDrawer`, `CartDrawerHost`), `landing/` (`SplitHero`, `LookbookIndex`, `StickyPackages`, `StudioFilmstrip`, `TestimonialsBand`), `motion/` (`SplitHeadline`, `SilkPigmentCanvas`), dan `pages/`.
- `src/engine/` & `src/motion/`: Lifecycle motion engine `GSAP` + `Lenis` (`env.ts`, `scroll.ts`, `reveal.ts`, `loader.ts`, `interactions.ts`, `transition.ts`, `next.tsx`, `setup.ts`).
- `src/data/`: Data konten bertipe statis (`site.ts`, `packages.ts`, `lookbook.ts`, `testimonials.ts`).
- `src/lib/`: Utilitas inti (`format.ts`), logika & store keranjang `localStorage` (`cart/`), kamus bilingual `ID/EN` (`i18n/`), dan `ThemeProvider` (`theme/`).
- `src/utils/supabase/`: Helper client, server, dan middleware `@supabase/ssr`.
- `prisma/`: Skema `schema.prisma` (`PostgreSQL`) dan migrasi SQL constraint eksklusi `sql/0001_slot_hold_exclusion.sql`.
- `public/images/`: Aset visual potret dan detail studio terkurasi.
- `tests/`: Unit test `Vitest` (`tests/unit/`) serta pengujian browser `Playwright` & `@axe-core/playwright` (`tests/e2e/`).

## Konvensi Bahasa & Format Kode

- Bahasa pemrograman: `TypeScript` (`strict: true`) pada `Next.js` 16 App Router dengan `Tailwind CSS` v4.
- Indentasi: 2 spasi untuk `TypeScript`, `TSX`, `CSS`, `JSON`, dan `Prisma`.
- Penamaan: `PascalCase` untuk komponen React, `camelCase` untuk helper/variabel, dan `kebab-case` untuk rute URL maupun file media.
- Linter & tipe statis: ESLint (`eslint-config-next`) dan `tsc --noEmit`.

## Prasyarat & Setup Lokal

1. Pastikan `Node.js >= 20` dan `npm` terpasang.
2. Salin `.env.example` menjadi `.env` atau `.env.local` dan lengkapi variabel Supabase (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWKS_URL`, `DATABASE_URL`, `DIRECT_URL`).
3. Instal dependensi dan browser Playwright bila menjalankan test E2E:

```powershell
npm install
npx playwright install chromium
```

## Perintah Pengembangan & Verifikasi

```powershell
# Server pengembangan lokal
npm run dev

# Validasi skema database Prisma
npx prisma validate

# Pemeriksaan tipe, lint, dan unit test Vitest
npm run typecheck
npm run lint
npm test

# Build produksi & jalankan server lokal
npm run build
npm run start -- -p 4400

# Pengujian E2E & aksesibilitas Playwright
npm run test:e2e
```

Untuk verifikasi dokumen dan kebersihan diff Git:

```powershell
git diff --check
git diff --cached --check
```
