# BookingWebMakeup

Web app pemesanan jasa makeup profesional untuk **Make Up by Nicha** berbasis `Next.js 16` App Router, `React 19`, `Tailwind CSS v4`, `GSAP` + `Lenis` + `Three.js`, `Prisma`, dan `Supabase`. Mencakup storefront editorial multi-halaman (`Home`, `Gallery` 2D parallax, `Artist` 4 babak + `Reach Me`, `Packages` limitless scroll), alur reservasi bergaya panel di `/book` (keranjang → jadwal → pembayaran → pelacakan tiket), **User Dashboard** (`/dashboard`), serta **Admin Console** (`/admin/*`) berbasis RBAC.

## Dokumentasi Proyek

- [Product Requirements Document](PRD.md) (`PRD.md`): Lingkup produk, alur user dan admin, arsitektur fullstack, model data relasional, dan kriteria penerimaan MVP.
- [Design DNA & Art Direction](DESIGN.md) (`DESIGN.md`): Sistem token warna Light/Dark (`Merah-Beige x Blush-Rose`), tipografi, komposisi editorial, serta spesifikasi `GSAP`, `Lenis`, dan `Three.js`.
- [Task Breakdown & Milestones](TASK.md) (`TASK.md`): Pemisahan track pembuatan antara Shared Foundation, Landing MPA, Booking & Panel User, serta Panel Admin.
- [Panel Admin, User & RBAC](docs/PANEL_ADMIN_USER_RBAC.md) (`docs/PANEL_ADMIN_USER_RBAC.md`): Arsitektur role `CLIENT`/`ADMIN`, proteksi route di `src/proxy.ts`, dan akun seed pengujian.
- [Alur Fitur Utama dan Peta Pembacaan Kode](docs/ALUR_FITUR_UTAMA.md) (`docs/ALUR_FITUR_UTAMA.md`): Urutan file, fungsi, API, dan tabel untuk katalog, autentikasi, booking, pembayaran, pelacakan, dashboard, dan admin.
- [Alur Kode Bergambar (Word)](docs/ALUR_FITUR_UTAMA_BERGAMBAR.docx) (`docs/ALUR_FITUR_UTAMA_BERGAMBAR.docx`): Enam diagram alur dan cuplikan kode bernomor baris untuk setiap perpindahan fungsi utama.
- [Panduan Mengubah Durasi Sesi Booking (Word)](docs/PANDUAN_UBAH_DURASI_BOOKING.docx) (`docs/PANDUAN_UBAH_DURASI_BOOKING.docx`): Langkah mengubah lama sesi layanan dari 2 jam menjadi 1 jam tanpa mengubah batas pembayaran.
- [Repository Guidelines](AGENTS.md) (`AGENTS.md`): Konvensi penulisan dokumen, struktur repositori, dan prosedur verifikasi perubahan.

## Prasyarat

- `Node.js >= 20` dan `npm >= 10`
- `Git`
- Project **Supabase (PostgreSQL)** aktif (opsional jika hanya ingin preview storefront statis, wajib untuk autentikasi `/login`, `/dashboard`, `/admin`, slot dinamis `/api/slots`, dan penyimpanan order ke database).

## Instalasi Lokal (Dari Clone Repo Hingga GSAP)

### 1. Clone Repositori

```powershell
git clone https://github.com/AnisaYuniar/BookingWebMakeup.git
cd BookingWebMakeup

# Pilih branch pengembangan aktif (atau tetap di main)
git checkout dev
```

> [!TIP]
> Jika di Windows muncul error TLS `schannel: SEC_E_UNTRUSTED_ROOT` saat `git clone`, `fetch`, atau `push`, tambahkan `-c http.sslBackend=openssl`:
>
> ```powershell
> git -c http.sslBackend=openssl clone https://github.com/AnisaYuniar/BookingWebMakeup.git
> ```

### 2. Instalasi Dependensi (`Next.js`, `Tailwind`, `Prisma`, `Supabase`, hingga `GSAP`)

Menjalankan `npm install` akan memasang seluruh paket yang tercatat pada `package.json` secara otomatis:

```powershell
npm install
```

Sebagai referensi struktur stack (atau jika Anda menginisialisasi ulang / memasang paket per lapisan secara manual):

```powershell
# 1) Core Next.js 16, React 19, TypeScript & Tailwind CSS v4
npm install next@16.5.0 react@19.3.1 react-dom@19.3.1
npm install -D typescript tailwindcss@4.3.3 @tailwindcss/turbopack@4.3.3 eslint eslint-config-next@16.5.0 @types/node @types/react @types/react-dom

# 2) Ikon, validasi skema, Prisma ORM & Supabase Auth/SSR
npm install @phosphor-icons/react zod @prisma/client @supabase/supabase-js @supabase/ssr @supabase/server
npm install -D prisma@6.19.3

# 3) Motion & Visual Engine: GSAP (ScrollTrigger), @gsap/react, Lenis, Motion & Three.js
npm install gsap @gsap/react lenis motion three
npm install -D @types/three
```

> [!NOTE]
> Konfigurasi runtime `GSAP` (`ScrollTrigger`), smooth scroll `Lenis`, dan transisi halaman sudah terhubung melalui `PageTransitionProvider` pada root layout. Provider mengoordinasikan siluet N dan entrance konten dari `src/engine/`. Tidak perlu registrasi manual tambahan setelah `npm install`.

### 3. Konfigurasi Variabel Environment

Salin `.env.example` menjadi `.env.local` lalu isi kredensial Supabase dan database Anda:

```powershell
# Windows PowerShell
Copy-Item .env.example .env.local
```

```bash
# macOS / Linux
cp .env.example .env.local
```

Variabel utama pada `.env.local`:

| Variabel | Kegunaan |
| :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | URL dasar metadata SEO & canonical (default lokal: `http://localhost:3000` atau `http://127.0.0.1:4400`). |
| `SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase Anda (`https://<project-ref>.supabase.co`). |
| `SUPABASE_PUBLISHABLE_KEY` & `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable/anon key untuk client dan SSR. |
| `SUPABASE_SECRET_KEY` | Service role / secret key khusus server (`src/lib/supabase/admin.ts`, `scripts/seed-panels.mjs`). |
| `SUPABASE_JWKS_URL` | Endpoint JWKS Supabase untuk verifikasi token. |
| `DATABASE_URL` | Koneksi PostgreSQL pooled (Transaction Pooler port `6543` dengan `?pgbouncer=true`). |
| `DIRECT_URL` | Koneksi langsung/Session Pooler PostgreSQL (port `5432`) untuk `prisma db push` dan migrasi. |
| `RESEND_API_KEY` & `RESEND_FROM_EMAIL` | Opsional untuk notifikasi email reservasi. |

### 4. Inisialisasi Prisma Client, Skema Database & Seed Data

```powershell
# Generate Prisma Client dari prisma/schema.prisma
npx prisma generate

# Validasi skema 12 tabel relasional
npx prisma validate

# Dorong skema ke database PostgreSQL / Supabase
npx prisma db push

# Seed katalog paket Pricelist.png, lookbook, metode pembayaran, dan jam kerja
node prisma/seed.mjs

# (Opsional) Seed akun & data demo untuk Panel User & Admin RBAC
node scripts/seed-panels.mjs
```

> [!NOTE]
> Untuk menerapkan constraint PostgreSQL anti *double-booking* (`btree_gist` exclusion constraint), trigger sinkronisasi `auth.users` ke `public."User"`, dan kolom pilihan pembayaran pada bukti, jalankan file SQL `prisma/sql/0000_init_schema.sql`, `prisma/sql/0001_slot_hold_exclusion.sql`, lalu `prisma/sql/0002_payment_proof_selection.sql` di Supabase SQL Editor. Pada database yang sudah ada, jalankan file `0002` sebelum mengaktifkan alur upload bukti baru.

> Untuk menyelaraskan metadata paket pada database lama dengan sesi reservasi tetap **2 jam**, jalankan `prisma/sql/0003_fixed_booking_duration.sql` setelah file SQL sebelumnya. Migrasi ini hanya memperbarui `ServicePackage`; jadwal `Order` dan `SlotHold` yang sudah dibuat tetap sama. Setiap booking baru menahan jam layanan selama 120 menit, sedangkan batas pembayaran tetap 2 jam sejak checkout.

### 5. Generate Route Types & Jalankan Server Next.js

```powershell
# Hasilkan tipe rute App Router (.next/types)
npx next typegen

# Jalankan Next.js dev server (Turbopack)
npm run dev
```

Buka `http://localhost:3000` di browser untuk melihat aplikasi berjalan.

### 6. Setup Browser Playwright (Opsional untuk E2E)

```powershell
npx playwright install chromium
```

## Struktur Repositori

- `src/app/`: Entry point rute `Next.js` App Router (`/`, `/lookbook`, `/lookbook/[slug]`, `/packages`, `/about`, `/book` untuk jadwal, `/track` dan `/track/[code]` untuk pelacakan, `/guest/payment/[code]` untuk pembayaran tamu, `/dashboard/payment/[code]` untuk pembayaran akun, `/login`, `/dashboard`, `/admin/*`), API routes (`/api/bookings`, `/api/bookings/track`, `/api/bookings/proof`, `/api/slots`), Server Actions (`actions/`), metadata SEO (`sitemap.ts`, `robots.ts`, `opengraph-image.tsx`, `icon.svg`), font lokal (`fonts.ts`), dan token responsif (`globals.css`).
- `src/proxy.ts`: Proteksi rute berbasis role (`CLIENT` / `ADMIN`) untuk `/dashboard` dan `/admin/*`.
- `src/components/`: Komponen UI terstruktur di bawah `layout/` (navigasi situs dan panel), `cart/` (keranjang), `booking/` (jadwal, ringkasan tiket, formulir pembayaran, dan layout guest), `landing/` (landing), `motion/` (animasi), `pages/` (halaman publik), `user/` (panel klien), dan `admin/` (panel admin).
- `src/components/transitions/`: Provider global, `TransitionLink` berbasis `next/link`, dan hook `usePageTransition` untuk navigasi programatis serta intent login.
- `src/components/tracking/`: Layout tracking mandiri, pencarian kode, status publik, detail privat, perjalanan tiket, motif botanikal, dan stylesheet editorial. Booking tamu dan pembayaran memakai stepper dua langkah; tracking bukan langkah checkout.
- `src/lib/booking/use-guest-ticket.ts`: Transport tiket bersama untuk tracking dan pembayaran, termasuk token sesi, pembatalan permintaan, serta pembaruan manual. Label tracking dan tujuh status tersedia dalam ID/EN melalui `Dictionary.tracking`.
- `src/components/booking/BookingCalendar.tsx` dan `BookingTimeGrid.tsx`: Kalender bulanan dan grid jam custom untuk booking tamu/akun. Seluruh jam operasional tetap terlihat, termasuk jam tidak tersedia dengan alasan singkat. `src/lib/booking/use-booking-slots.ts` mengelola pembatalan request, validasi pilihan, retry, dan penyegaran setelah konflik; label tersedia melalui `Dictionary.bookingSchedule`. API `/api/slots` mempertahankan `slots` dan menambahkan `slotOptions: { time, available, reason }[]` tanpa detail pemesan.
- `src/engine/` & `src/motion/`: Lifecycle `GSAP` + `Lenis`, pemuatan aset awal, entrance konten, state machine navigasi, pemetaan judul, dan sapuan satu garis N mengikuti kemiringan Newsreader italic lokal.
- `src/data/`: Data konten bertipe statis (`site.ts`, `packages.ts`, `lookbook.ts`, `showcase.ts`, `testimonials.ts`, `faq.ts`).
- `src/lib/`: Utilitas format (`format.ts`), logika & store keranjang `localStorage` (`cart/`), engine slot & tiket (`booking/`), autentikasi & RBAC (`auth/`), klien Supabase (`supabase/`), kamus bilingual `ID/EN` (`i18n/`), dan `ThemeProvider` (`theme/`).
- `prisma/` & `scripts/`: Skema `schema.prisma`, migrasi SQL `prisma/sql/`, seed dasar `prisma/seed.mjs`, dan seed panel RBAC `scripts/seed-panels.mjs`.
- `public/images/`: Aset potret riasan, cutout artis, dan foto studio.
- `tests/`: Unit test `Vitest` (`tests/unit/`) serta pengujian browser `Playwright` & `@axe-core/playwright` (`tests/e2e/`).
- `docs/diagrams/`: Sumber Mermaid diagram Bab 4 (`.mmd`) dan hasil PNG di `rendered/`; diagram pemesanan dibagi menjadi bagian awal dan `lanjutan` dengan konektor bernomor.
- `docs/ALUR_FITUR_UTAMA.md`: Panduan penelusuran kode dari rute ke komponen, fungsi bisnis, API atau Server Action, dan penyimpanan data.
- `docs/code-flow/`: PNG cuplikan kode di `screenshots/`, serta PNG dan sumber Mermaid diagram alur di `diagrams/`.
- `docs/ALUR_FITUR_UTAMA_BERGAMBAR.docx`: Panduan Word bergambar yang dibuat dari kode sumber terkini.
- `docs/PANDUAN_UBAH_DURASI_BOOKING.docx`: Panduan Word untuk demo perubahan durasi sesi booking melalui satu baris konstanta, diikuti migrasi metadata database setelah demo.
- `scripts/render-activity-diagrams.py`: Renderer delapan gambar untuk tujuh Activity Diagram Bab 4, termasuk judul dan bingkai di atas gambar.
- `scripts/build-code-flow-doc.py`: Pembuat ulang cuplikan kode, diagram alur, dan panduan Word bergambar.

## Konvensi Bahasa & Format Kode

- Bahasa pemrograman: `TypeScript` (`strict: true`) pada `Next.js 16` App Router dengan `Tailwind CSS v4`.
- Indentasi: 2 spasi untuk `TypeScript`, `TSX`, `CSS`, `JSON`, dan `Prisma`.
- Penamaan: `PascalCase` untuk komponen React, `camelCase` untuk helper/variabel, dan `kebab-case` untuk rute URL maupun file media.
- Linter & pemeriksaan tipe statis: ESLint (`eslint-config-next`) dan `tsc --noEmit`.
- Script Python memakai indentasi 4 spasi, nama `snake_case` untuk fungsi/variabel, dan formatter `Black`.

## Render Activity Diagram Bab 4

Gunakan `Node.js >= 22.13`, `Python 3`, dan `Pillow`. Script memakai `@mermaid-js/mermaid-cli@12.2.0` yang dipatok dan browser Chromium milik Playwright.

```powershell
npm install
npx playwright install chromium
python -m pip install Pillow
python scripts/render-activity-diagrams.py
```

Periksa delapan PNG di `docs/diagrams/rendered/` sebelum memasukkannya ke `docs/Anisa Yuniar Rahmawati_TA_revisi.docx`. Berkas `04b-act-uc3-booking-lanjutan.mmd` melanjutkan `04-act-uc3-booking.mmd` pada konektor `1`.

## Perbarui Dokumentasi Alur Kode Bergambar

Gunakan `Python 3`, `python-docx`, dan `Pillow`. Script membaca fungsi langsung dari `src/`, sehingga nomor baris dan gambar dapat diperbarui setelah kode berubah.

```powershell
python -m pip install python-docx Pillow
python scripts/build-code-flow-doc.py
```

Hasilnya ada di `docs/ALUR_FITUR_UTAMA_BERGAMBAR.docx` dan `docs/code-flow/`. Font gambar memakai Cascadia Code dan Arial di Windows, atau DejaVu Sans Mono dan Liberation Sans di Linux.

## Perintah Pengembangan & Verifikasi

```powershell
# Server pengembangan lokal (http://localhost:3000)
npm run dev

# Validasi tipe, lint, dan seluruh unit test Vitest
npm run typecheck
npm run lint
npm test

# Build produksi & jalankan server lokal
npm run build
npm run start -- -p 4400

# Pengujian E2E & aksesibilitas Playwright (Storefront + 4 breakpoint)
npm run test:e2e -- tests/e2e/landing-mpa.spec.ts

# Kebersihan whitespace & diff Git
git diff --check
git diff --cached --check
```
