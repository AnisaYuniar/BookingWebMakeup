# TASK: Roadmap Build & Pemisahan Track Make Up by Nicha

Dokumen ini memecah implementasi web app **Make Up by Nicha** menjadi empat track terpisah (**Shared Foundation**, **Landing Editorial**, **Panel User & Booking Flow**, serta **Panel Admin**) lengkap dengan **sub-task** dan **milestone terukur pada setiap task maupun sub-task**, selaras dengan [PRD.md](PRD.md) dan [DESIGN.md](DESIGN.md).

---

## 1. Peta Milestone Utama & Pemisahan Track

| Kode | Milestone Utama | Track Pemilik | Dependensi | Exit Gate (Kriteria Lulus) |
| :--- | :--- | :--- | :--- | :--- |
| `M0` | **Spec & Design Lock** | Dokumen | `PRD.md`, `DESIGN.md` | Dokumen PRD, Design DNA, dan breakdown task disetujui klien (`Selesai`). |
| `M1` | **Core Foundation Ready** | Track 0 (Shared Core) | `M0` | Project Next.js berjalan, skema PostgreSQL + `btree_gist` aktif, bucket Storage privat siap, token Light/Dark & i18n `ID/EN` terpasang, `slot-engine` lulus unit test. |
| `M2` | **Public Landing Editorial Live** | Track A (Landing) | `M1` | Halaman `/`, `/lookbook`, `/packages`, `SplitHero` + `SilkPigmentCanvas`, `GSAP`/`Lenis`, serta 404 lulus audit Awwwards, WCAG AA, dan reduced-motion. |
| `M3` | **Client Booking & User Panel Live** | Track B (User) | `M1` (paralel dengan Track A) | Keranjang multi-paket, checkout atomik (`SlotHold` 2 jam), upload 3 foto referensi, `/track/[code]`, `/dashboard`, dan upload bukti bayar lulus E2E. |
| `M4` | **Admin Panel & Verification Live** | Track C (Admin) | `M1`, `M3` | Admin `/admin/*` mampu memverifikasi/menolak bukti bayar via signed URL, mengunci slot permanen, mengirim email `Resend`, dan mengatur jadwal/paket/lookbook. |
| `M5` | **Production Release Ready** | Track D (QA & Release) | `M2`, `M3`, `M4` | Seluruh E2E lintas peran (Guest/User -> Admin -> User Panel) lulus, LCP mobile `< 2.5s`, CLS `< 0.05`, `0` error axe critical/serious. |

```mermaid
flowchart LR
    M0["M0: PRD & DESIGN.md"] --> M1["M1: Track 0 Shared Foundation"]
    M1 --> M2["M2: Track A Public Landing"]
    M1 --> M3["M3: Track B Booking & User Panel"]
    M3 --> M4["M4: Track C Admin Panel"]
    M2 --> M5["M5: Track D Integrasi & Release QA"]
    M4 --> M5
```

---

## 2. Track 0: Shared Foundation (`M1`)

Track ini menyediakan pondasi tunggal yang dipakai bersama oleh **Track A (Landing)**, **Track B (User Panel & Booking)**, dan **Track C (Admin Panel)** agar tidak terjadi duplikasi token, skema data, maupun logika jadwal.

### T0.1: Scaffolding Next.js, Tailwind v4, Token Tema & Bilingual Dictionary

**Milestone Task (`M1.1`):** Aplikasi Next.js App Router (`TypeScript` strict) terpasang dengan token warna Light/Dark (`DESIGN.md`), font self-hosted/Google, sistem `ID/EN`, dan lolos `npm run typecheck && npm run build`.

- [ ] **ST-0.1.1:** Inisialisasi project `Next.js` App Router (`TypeScript`, ESLint, `src/` layout) beserta dependensi inti (`tailwindcss`, `zod`, `@phosphor-icons/react`, `vitest`, `@playwright/test`).
  - *Milestone:* Server dev lokal (`npm run dev`) dan runner `vitest` dapat dijalankan tanpa error konfigurasi.
- [ ] **ST-0.1.2:** Konfigurasi CSS custom properties Light (`#F7F2EC`, `#EFE7DD`, `#F2D6D3`, `#1B1615`, `#9E1F2E`) dan Dark (`#120E0E`, `#1D1716`, `#2B1D1E`, `#F2EAE1`, `#E05A68`) di `src/app/globals.css`, serta `ThemeProvider` (`[data-theme="light" | "dark"]`).
  - *Milestone:* Pergantian tema Light/Dark memperbarui seluruh token warna tanpa *flash of unstyled content* dan lolos kontras WCAG AA (`>= 4.5:1`).
- [ ] **ST-0.1.3:** Pasang tipografi `Switzer` (`next/font/local`), `Newsreader` italic (`next/font/google`), dan `Geist Mono` (`tabular-nums`) plus helper format mata uang `formatIdr()` di `src/lib/format.ts`.
  - *Milestone:* Font ter-render tanpa fallback ke sistem default dan seluruh angka harga/jam memakai `tabular-nums`.
- [ ] **ST-0.1.4:** Bangun kamus bilingual `ID / EN` (`src/lib/i18n/dictionaries.ts`) dan `LocaleProvider` untuk navigasi, status order, email, dan error form.
  - *Milestone:* Toggle `ID / EN` mengubah teks UI secara menyeluruh dan nol karakter em-dash (`—` / `–`) lolos dalam audit string.

### T0.2: Database Schema, Constraint Anti-Double-Booking & Storage Privat

**Milestone Task (`M1.2`):** Skema database PostgreSQL (Supabase), ekstensi `btree_gist`, constraint eksklusi `SlotHold`, bucket Storage privat, dan seed data awal aktif serta teruji.

- [ ] **ST-0.2.1:** Buat skema ORM (`prisma/schema.prisma` atau `src/db/schema.ts`) untuk `User`, `ServicePackage`, `Order`, `OrderItem`, `SlotHold`, `PaymentProof`, `ReferenceImage`, `WorkingSchedule`, `BlockedWindow`, dan `LookbookItem`.
  - *Milestone:* Migrasi database berjalan bersih ke instance PostgreSQL Supabase tanpa error relasi/foreign key.
- [ ] **ST-0.2.2:** Tambahkan migrasi SQL `CREATE EXTENSION IF NOT EXISTS btree_gist;` dan exclusion constraint `EXCLUDE USING gist (tstzrange(start_at, end_at) WITH &&) WHERE (lock_state IN ('HELD', 'CONFIRMED'))` pada `SlotHold`.
  - *Milestone:* Percobaan insert dua `SlotHold` bertumpuk di database secara langsung ditolak oleh constraint PostgreSQL.
- [ ] **ST-0.2.3:** Konfigurasi Supabase Auth (Email/Password + Google OAuth opsional + role `CLIENT | ADMIN`) dan dua bucket Storage privat (`payment-proofs`, `booking-references`) dengan aturan validasi MIME (`jpeg/png/webp`, max `5 MB`).
  - *Milestone:* Upload dan unduh via *short-lived signed URL* hanya berhasil untuk pemilik order atau user ber-role `ADMIN`.
- [ ] **ST-0.2.4:** Buat seed script (`src/db/seed.ts`) berisi 4 kategori paket makeup (`BRIDAL`, `GRADUATION`, `EDITORIAL`, `PARTY`), 6+ item Lookbook, dan jadwal kerja default Nicha (`05:00 - 20:00`).
  - *Milestone:* Menjalankan seed script mengisi data awal secara idempoten untuk kebutuhan dev dan testing.

### T0.3: Dynamic Slot Engine & Test Suite Konkurensi

**Milestone Task (`M1.3`):** Engine penghitung slot waktu dinamis (`src/lib/booking/slot-engine.ts`) akurat menghitung durasi multi-paket + buffer dan lulus seluruh unit/integration test Vitest.

- [ ] **ST-0.3.1:** Implementasikan fungsi `calculateRequiredMinutes(items, location)` untuk menjumlahkan `durationMinutes * quantity`, `bufferMinutes`, dan `travelBufferMinutes` (khusus `HOME_SERVICE`).
  - *Milestone:* Unit test memverifikasi perhitungan durasi keranjang tunggal maupun multi-paket tepat hingga ke menit.
- [ ] **ST-0.3.2:** Implementasikan `getAvailableSlots(date, totalMinutes)` yang menggabungkan `WorkingSchedule` harian (termasuk jam subuh), `BlockedWindow`, dan `SlotHold` aktif (`HELD` dengan `expiresAt > now()` atau `CONFIRMED`).
  - *Milestone:* Unit test memastikan jam yang terblokir, jam cuti, dan jam yang masih di-hold tidak muncul di daftar slot tersedia.
- [ ] **ST-0.3.3:** Implementasikan `expireStaleHolds()` dan transaksi checkout atomik yang melepaskan hold kedaluwarsa (`> 2 jam`) sebelum mengunci slot baru.
  - *Milestone:* Tes konkurensi paralel dua booking di slot sama membuktikan tepat 1 transaksi berhasil dan 1 transaksi mendapat error konflik terstruktur.

---

## 3. Track A: Public Landing & Editorial Experience (`M2`)

Track ini berfokus pada seluruh pengalaman publik, estetika gabungan **Sonder Tattoo x Noho**, *Awwwards-grade motion*, *Three.js shader*, dan konversi dari pengunjung menjadi item di keranjang. **Track A tidak bergantung pada Panel Admin maupun halaman User Dashboard.**

### TA.1: Motion Engine, Corner Nav & Continuity Shell

**Milestone Task (`M2.1`):** Sistem smooth scroll `Lenis` + `GSAP ScrollTrigger` aktif terisolasi, *4-corner navigation* satu baris di desktop dan drawer aksesibel di mobile, serta transisi/loader bekerja mulus pada `60 fps`.

- [ ] **ST-A.1.1:** Setup registrasi plugin GSAP (`ScrollTrigger`, `SplitText`, `CustomEase` *"Sweep & Settle"*) di `src/lib/gsap.ts` dan wrapper `SmoothScroll` (`lenis/react` synced ke `gsap.ticker`, `lagSmoothing(0)`).
  - *Milestone:* Scroll halus berjalan di seluruh halaman tanpa konflik event listener dan otomatis mati pada `prefers-reduced-motion: reduce`.
- [ ] **ST-A.1.2:** Bangun `CornerNav` (`<= 72px` desktop) berisi brand, tautan Lookbook, Packages, Track Ticket (`/track`), toggle `ID / EN`, toggle `Light / Dark`, tombol login/panel user, dan pemicu `Cart (n)`, plus mobile menu overlay dengan *focus trap* dan tombol `Escape`.
  - *Milestone:* Navigasi tampil 1 baris rapi pada `1024px-1440px` dan seluruh target tap di `390px` berukuran `>= 44x44px`.
- [ ] **ST-A.1.3:** Implementasikan loader sesi awal singkat (`<= 1.6s`) yang menyatu mulus ke frame hero pertama serta halaman `/404` bertema editorial atelier.
  - *Milestone:* Waktu tunggu loader tidak melebihi `1.6s`, terlewati otomatis pada `reduced-motion`, dan `/404` menampilkan navigasi kembali ke beranda.

### TA.2: Split-Frame Hero & Three.js Silk-Pigment Shader

**Milestone Task (`M2.2`):** Komponen `SplitHero` (`min-h-[100dvh]`) dan `SilkPigmentCanvas` tampil lengkap pada *first viewport* desktop & mobile dengan fallback poster statis penuh.

- [ ] **ST-A.2.1:** Buat komponen `SplitHero` (`Noho`-inspired split frame 1px): kiri berisi 1 eyebrow (`1/3`), `H1` maksimal 2 baris (`Switzer`), subtext `<= 20 kata`, dan 1 CTA utama konsisten (`Reservasi Jadwal` / `Book Session`); kanan berisi bingkai potret editorial.
  - *Milestone:* Pada viewport `1440x900` dan `390x844`, judul, subtext, CTA, dan visual utama terlihat penuh tanpa perlu scroll.
- [ ] **ST-A.2.2:** Bangun shader Three.js `SilkPigmentCanvas` (`THREE.Timer`, palet `#F7F2EC`, `#F2D6D3`, `#9E1F2E` / mode Dark) di balik potret kanan dengan cap `dpr <= 2`, jeda otomatis via `IntersectionObserver` dan `visibilitychange`, serta `dispose()` penuh saat unmount.
  - *Milestone:* Chrome Performance & memory snapshot menunjukkan 0 memory leak saat navigasi dan loop berhenti otomatis saat offscreen.
- [ ] **ST-A.2.3:** Terapkan animasi intro `SplitText` hero (`useGSAP` scoped) dan fallback poster gambar statis penuh untuk `prefers-reduced-motion: reduce` atau perangkat tanpa dukungan WebGL.
  - *Milestone:* Mematikan JS/WebGL atau mengaktifkan `prefers-reduced-motion` tetap menampilkan hero yang utuh dan kontras `>= 4.5:1`.

### TA.3: Editorial Sections, Lookbook Index & Package Chapters

**Milestone Task (`M2.3`):** Seluruh section landing page (`/`) serta halaman `/lookbook` dan `/packages` tersusun tanpa pengulangan layout family dan terhubung ke state keranjang klien.

- [ ] **ST-A.3.1:** Bangun section **Lookbook Index** (`Obys/Sonder`-inspired) lengkap dengan filter kategori gaya (*All, Bridal, Soft Glam, Graduation, Editorial*) dan floating cursor image preview (`gsap.quickTo` di desktop, inline thumbnail `64x80px` di mobile `< 768px`).
  - *Milestone:* Filter bekerja instan tanpa reload halaman dan pratinjau mengikuti kursor mulus tanpa *layout thrashing*.
- [ ] **ST-A.3.2:** Bangun section **Sticky Narrative: Static Packages** (ringkasan durasi/aturan booking sticky di kiri + daftar baris paket tetap dengan tombol `+ Tambah ke Keranjang` di kanan) dan halaman detail `/packages`.
  - *Milestone:* Setiap paket menampilkan harga `IDR`, durasi menit, cakupan layanan, serta langsung memperbarui jumlah item di `CartDrawer`.
- [ ] **ST-A.3.3:** Bangun section **Horizontal Filmstrip: Studio Atmosphere & Ritual** (`Sonder`-inspired: hygiene, studio/home kit, foto referensi, penguncian jam pasti) dengan `GSAP ScrollTrigger` pin di desktop dan native `scroll-snap` di mobile.
  - *Milestone:* Pin dimulai tepat di `top top` pada desktop tanpa setengah slide terpotong, dan dapat digeser mulus dengan sentuhan jari di `390px`.
- [ ] **ST-A.3.4:** Bangun section **Testimonials Band** (kutipan maksimal 3 baris dalam `Newsreader` italic + foto avatar nyata) dan **Footer Finale** penuh (giant CTA `Reservasi Jadwal` / `Book Session`, jam studio, tautan `/track`, colophon).
  - *Milestone:* Audit copy dan layout memastikan maksimal 1 eyebrow per 3 section, nol em-dash, dan tidak ada 2 layout family identik.

### TA.4: Audit Awwwards, Aksesibilitas & Performa Track A

**Milestone Task (`M2.4`):** Halaman publik Track A lulus audit teknis dan visual sebelum diintegrasikan ke release akhir.

- [ ] **ST-A.4.1:** Jalankan audit `@axe-core/playwright` + keyboard tab test pada halaman `/`, `/lookbook`, dan `/packages` di mode Light maupun Dark serta bahasa `ID` dan `EN`.
  - *Milestone:* `0` pelanggaran axe kategori *critical* atau *serious* dan seluruh stop fokus terlihat dengan ring warna aksen.
- [ ] **ST-A.4.2:** Uji produksi build (`npm run build && npm start`) untuk LCP mobile `< 2.5s`, CLS `< 0.05`, `0` horizontal overflow di `390px`, dan `0` teks tersembunyi pada `prefers-reduced-motion`.
  - *Milestone:* Laporan performa dan tangkapan layar desktop (`1440px`) + mobile (`390px`) memenuhi seluruh ambang batas di `DESIGN.md`.

---

## 4. Track B: Client Booking Flow, Guest Tracking & Panel User (`M3`)

Track ini membangun seluruh transaksi klien: keranjang multi-paket satu tanggal, form checkout ala **Sonder Tattoo** dengan upload foto referensi, penguncian slot 2 jam, halaman tracking tamu, dan **Panel User** untuk login serta upload bukti bayar.

### TB.1: Persistent Multi-Package Cart (`CartDrawer`)

**Milestone Task (`M3.1`):** Klien dapat menambah, mengubah kuantitas, atau menghapus beberapa paket untuk satu sesi acara dari halaman mana saja, lengkap dengan kalkulasi total harga `IDR` dan total durasi pengerjaan.

- [ ] **ST-B.1.1:** Buat state store keranjang (`localStorage`-persisted + sinkronisasi SSR-safe) di `src/lib/cart/cart-store.ts` yang menyimpan daftar `packageId`, `quantity`, total harga `IDR`, dan total durasi menit.
  - *Milestone:* Reload browser tidak menghilangkan isi keranjang dan total durasi/harga selalu terhitung akurat.
- [ ] **ST-B.1.2:** Bangun komponen `CartDrawer` menggunakan `motion/react` (`useReducedMotion`) dengan kontrol `+ / -` kuantitas, hapus item, ringkasan durasi, dan tombol CTA menuju `/book`.
  - *Milestone:* Drawer dapat dibuka/tutup lewat keyboard (`Escape`), focus kembali ke pemicu, dan memblokir tombol checkout jika keranjang kosong.

### TB.2: Halaman Checkout, Studio/Home Service & Upload Foto Referensi (`/book`)

**Milestone Task (`M3.2`):** Klien (tanpa login maupun sudah login) dapat memilih tanggal, slot waktu dinamis, lokasi Studio/Home Service, mengisi catatan kulit, mengunggah maksimal 3 foto referensi, dan membuat order atomik dengan hold 2 jam.

- [ ] **ST-B.2.1:** Bangun pemilihan lokasi layanan (`Studio` vs `Home Service` + input alamat wajib untuk Home Service) dan kalender tanggal + slot jam dinamis yang memanggil `GET /api/slots?date=...&duration=...&location=...`.
  - *Milestone:* Mengganti paket atau beralih dari `Studio` ke `Home Service` otomatis memperbarui slot jam yang tersedia sesuai penambahan `travelBufferMinutes`.
- [ ] **ST-B.2.2:** Bangun form detail klien (nama, email, WhatsApp), catatan kondisi kulit/alergi, dan uploader maksimal **3 foto referensi** (pratinjau lokal, validasi ukuran `<= 5 MB` & format `jpg/png/webp`, upload ke bucket privat `booking-references`).
  - *Milestone:* Validasi inline `onBlur` menolak file > 5 MB atau format non-gambar serta mencegah submit lebih dari 3 foto referensi.
- [ ] **ST-B.2.3:** Buat Server Action `createBookingAction` dengan validasi Zod yang menjalankan transaksi database (`Order` + `OrderItem` + `ReferenceImage` + `SlotHold` `2 jam`), memicu email `Resend` instruksi pembayaran, lalu mengarahkan klien ke `/track/[code]`.
  - *Milestone:* Jika 2 klien men-submit slot sama secara bersamaan, tepat 1 klien sukses mendapat tiket `NCHA-XXXXXX` dan klien kedua melihat pesan slot baru saja diambil.

### TB.3: Guest Ticket Tracking & Upload Bukti Pembayaran (`/track/[code]`)

**Milestone Task (`M3.3`):** Klien tamu maupun klien login dapat memantau timer kedaluwarsa hold 2 jam, melihat detail instruksi transfer statis, mengunggah bukti transfer, serta melihat perubahan status verifikasi dari admin.

- [ ] **ST-B.3.1:** Bangun halaman `/track/[code]` dengan validasi token akses tamu (atau pemilik order terautentikasi) yang menampilkan status timeline order, hitung mundur 2 jam saat `PENDING_PAYMENT`, rincian paket, dan instruksi rekening bank / QRIS statis.
  - *Milestone:* Data sensitif alamat/HP tamu tidak terekspos tanpa token akses atau sesi pemilik order yang sah.
- [ ] **ST-B.3.2:** Buat form & Server Action `submitPaymentProofAction` untuk mengunggah foto bukti bayar ke bucket privat `payment-proofs`, mengisi nama pengirim + nomor referensi, dan mengubah status order menjadi `WAITING_VERIFICATION`.
  - *Milestone:* Setelah submit bukti bayar, status berubah ke `WAITING_VERIFICATION` dan bukti langsung masuk ke antrean Panel Admin.
- [ ] **ST-B.3.3:** Tambahkan dukungan status `PAYMENT_REJECTED` pada `/track/[code]` yang menampilkan catatan alasan penolakan dari admin serta form **Upload Ulang Bukti Pembayaran**.
  - *Milestone:* Klien yang bukti transfernya ditolak dapat mengirim bukti baru dan status kembali ke `WAITING_VERIFICATION`.

### TB.4: Autentikasi Opsional & Panel User (`/login`, `/register`, `/dashboard`)

**Milestone Task (`M3.4`):** Klien dapat login/daftar sebelum maupun sesudah checkout untuk melihat seluruh riwayat booking dan memantau status pembayaran di satu dashboard pribadi.

- [ ] **ST-B.4.1:** Bangun halaman `/login` dan `/register` terintegrasi Supabase Auth beserta fitur klaim order tamu yang memiliki email terverifikasi sama ke `userId` klien.
  - *Milestone:* User yang awalnya memesan tanpa login lalu mendaftar/login dengan email yang sama melihat tiketnya otomatis muncul di `/dashboard`.
- [ ] **ST-B.4.2:** Bangun halaman **Panel User** (`/dashboard`) dengan daftar booking aktif & riwayat, badge status warna semantik (`Pending Payment`, `Waiting Verification`, `Payment Rejected`, `Verified / Paid`, `Completed`, `Expired`), serta aksi cepat unggah/re-upload bukti transfer.
  - *Milestone:* Perubahan status verifikasi oleh admin di Track C langsung tercermin saat Panel User dimuat ulang atau di-refresh.

---

## 5. Track C: Admin Panel & Operasional Nicha (`M4`)

Track ini menyediakan ruang kerja khusus Nicha (`/admin/*`) yang terproteksi role `ADMIN` untuk memverifikasi pembayaran manual, mengatur jam operasional/cuti, serta mengelola katalog paket dan Lookbook tanpa menyentuh kode.

### TC.1: Proteksi Admin, Layout Operasional & Ringkasan Harian (`/admin`)

**Milestone Task (`M4.1`):** Middleware dan layout `/admin/*` memblokir seluruh akses non-admin (`CLIENT`/anonim) serta menampilkan ringkasan antrean verifikasi dan jadwal terdekat.

- [ ] **ST-C.1.1:** Implementasikan route guard middleware & pemeriksaan server-side role `ADMIN` pada seluruh layout `/admin/*` dan seluruh admin Server Actions (`src/app/actions/admin.ts`).
  - *Milestone:* Test otorisasi memastikan user `CLIENT` atau tamu mendapat penolakan (`401`/`403`) saat memanggil endpoint/action admin.
- [ ] **ST-C.1.2:** Bangun UI layout Admin yang ringkas, high-contrast (`tabular-nums`), bebas clutter landing page, berisi kartu ringkasan jumlah order `Waiting Verification`, jadwal hari ini, dan total pendapatan terverifikasi bulan berjalan.
  - *Milestone:* Halaman `/admin` menampilkan metrik real dari database tanpa angka dummy.

### TC.2: Antrean Verifikasi Pembayaran Manual (`/admin/orders`)

**Milestone Task (`M4.2`):** Admin dapat memeriksa foto bukti transfer + foto referensi makeup klien, lalu mengeksekusi `Approve`, `Reject` (dengan alasan), `Complete`, atau `Cancel` sambil memicu update status di Panel User dan email klien.

- [ ] **ST-C.2.1:** Bangun daftar order pada `/admin/orders` dengan filter status (`ALL`, `PENDING_PAYMENT`, `WAITING_VERIFICATION`, `PAYMENT_REJECTED`, `VERIFIED_PAID`, `COMPLETED`, `EXPIRED`, `CANCELLED`) dan pencarian berdasarkan kode tiket atau nama klien.
  - *Milestone:* Filter dan pencarian mengembalikan daftar order terurut secara akurat dengan pagination/limit yang cepat.
- [ ] **ST-C.2.2:** Bangun panel detail order yang menampilkan pratinjau bukti bayar + maksimal 3 foto referensi klien melalui *short-lived signed URL*, catatan kulit, alamat Home Service, dan tombol 1-klik `Follow Up WhatsApp` (`https://wa.me/...` terisi kode tiket & nama klien).
  - *Milestone:* Gambar privat hanya dapat dilihat admin yang login dan tautan WA terbuka dengan pesan pra-isi bilingual yang sesuai.
- [ ] **ST-C.2.3:** Implementasikan Server Action `verifyPaymentAction` (`APPROVE` -> `VERIFIED_PAID` + `SlotHold.lockState = CONFIRMED`; `REJECT` -> `PAYMENT_REJECTED` + wajib isi `adminNote`) serta `updateOrderLifecycleAction` (`COMPLETED` / `CANCELLED` yang melepas slot saat dibatalkan), keduanya terhubung ke email `Resend`.
  - *Milestone:* Seketika setelah admin klik `Approve` atau `Reject`, status di `/dashboard` dan `/track/[code]` berubah dan email notifikasi terkirim.

### TC.3: Manajemen Jadwal Kerja & Blokir Tanggal (`/admin/schedule`)

**Milestone Task (`M4.3`):** Nicha dapat mengubah jam operasional harian (termasuk slot subuh/dini hari) dan memblokir tanggal atau jam tertentu, yang langsung memengaruhi slot di `/book`.

- [ ] **ST-C.3.1:** Bangun editor `WorkingSchedule` per hari (`Senin - Minggu`: status buka/tutup, jam mulai mis. `04:30`, jam selesai mis. `20:00`) dan simpan via Server Action tervalidasi Zod.
  - *Milestone:* Mengubah jam buka hari tertentu langsung memperbarui daftar jam tersedia di `/api/slots`.
- [ ] **ST-C.3.2:** Bangun CRUD `BlockedWindow` (blokir satu hari penuh atau rentang jam tertentu dengan alasan cuti/libur/event offline).
  - *Milestone:* Tanggal/jam yang diblokir tidak lagi dapat dipilih klien pada halaman checkout `/book`.

### TC.4: Manajemen Katalog Paket & Portfolio Lookbook (`/admin/packages`, `/admin/lookbook`)

**Milestone Task (`M4.4`):** Nicha dapat menambah, mengedit, dan menonaktifkan paket makeup serta item Lookbook yang tampil di Landing Page Track A.

- [ ] **ST-C.4.1:** Bangun CRUD `ServicePackage` (`/admin/packages`) mencakup nama `ID` & `EN`, kategori, deskripsi, harga `IDR`, `durationMinutes`, `bufferMinutes`, status aktif, dan unggahan gambar paket.
  - *Milestone:* Perubahan harga/durasi paket di Admin otomatis tercermin di Landing Page Track A dan kalkulator durasi Track B.
- [ ] **ST-C.4.2:** Bangun CRUD `LookbookItem` (`/admin/lookbook`) mencakup judul `ID` & `EN`, `styleTag`, tautan ke `ServicePackage`, urutan tampil, dan foto Lookbook.
  - *Milestone:* Item Lookbook baru langsung muncul pada filter Lookbook Index di Landing Page.

---

## 6. Track D: Integrasi Lintas Track, Hardening & Release QA (`M5`)

Track akhir memastikan **Landing (Track A)**, **User Flow & Panel (Track B)**, dan **Admin Panel (Track C)** bekerja menyatu secara aman, cepat, dan siap produksi.

### TD.1: End-to-End Integration & Email Pipeline

**Milestone Task (`M5.1`):** Seluruh alur bisnis lintas pengguna lulus pengujian E2E Playwright otomatis dari Landing -> Checkout -> Upload Bukti -> Verifikasi Admin -> Panel User.

- [ ] **ST-D.1.1:** Integrasikan template email bilingual (`ID / EN`) di `src/lib/email/resend.ts` untuk 4 event: Ticket Created, Payment Verified, Payment Rejected, dan Order Completed/Expired.
  - *Milestone:* Pengujian template memastikan format `IDR`, tanggal lokal, dan tautan `/track/[code]` terkirim tanpa error.
- [ ] **ST-D.1.2:** Tulis skenario E2E Playwright (`tests/e2e/booking-to-admin.spec.ts`) yang menguji dua alur lengkap: (1) Guest checkout -> upload bukti -> Admin Reject -> Re-upload -> Admin Approve -> Verified di `/track/[code]`, dan (2) Logged-in client checkout -> Verified tampil di `/dashboard`.
  - *Milestone:* Seluruh skenario Playwright lulus 100% pada build produksi lokal tanpa flake.

### TD.2: Security Hardening, Final QA & Dokumentasi Runbook

**Milestone Task (`M5.2`):** Celah keamanan umum tertutup, target performa/aksesibilitas Awwwards terpenuhi, dan `README.md` diperbarui dengan panduan instalasi serta test lengkap.

- [ ] **ST-D.2.1:** Audit keamanan seluruh Server Actions, API routes, signed URL Storage, validasi Zod, serta proteksi rate-limit sederhana pada endpoint tracking/checkout.
  - *Milestone:* Tidak ada endpoint publik yang membocorkan PII atau mengizinkan mutasi status tanpa hak akses yang sah.
- [ ] **ST-D.2.2:** Jalankan `npm run typecheck && npm run lint && npm run build`, perbarui `README.md` dengan prasyarat `.env`, perintah migrasi, seed, start server, dan test runner sesuai [AGENTS.md](AGENTS.md), lalu verifikasi `git diff --check`.
  - *Milestone:* Build produksi bersih, seluruh test unit + E2E lulus, dan developer baru dapat menjalankan proyek dari fresh checkout mengikuti `README.md`.
