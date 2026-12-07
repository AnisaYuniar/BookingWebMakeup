# PRD: Make Up by Nicha

## 1. Tujuan & Ringkasan Produk

**Make Up by Nicha** adalah web app pemesanan jasa makeup profesional yang menggantikan proses reservasi manual via chat dengan pengalaman editorial modern dan sistem booking terstruktur.

Produk ini memadukan kejelasan alur konsultasi hangat ala **Sonder Tattoo London** (filter portofolio lookbook, catatan kondisi kulit, unggah foto referensi) dengan presisi grid arsitektural, *split-frame hero*, dan *dark/light parity* ala **Noho**, serta sistem warna terkurasi **Make Up by Nicha x Merah-Beige**.

Target utama MVP adalah:
- Menghilangkan miskomunikasi jadwal, durasi pengerjaan, lokasi (Studio vs Home Service), dan harga melalui katalog paket tetap serta kalkulator slot dinamis anti *double-booking*.
- Memberikan transparansi penuh status pembayaran berbasis verifikasi manual admin: klien mengunggah bukti transfer pada tiket/panel user, admin memverifikasi mutasi rekening di panel admin, dan status booking di panel user maupun halaman tracking berubah seketika.
- Mendukung audiens lokal dan internasional melalui antarmuka **Bilingual (`ID / EN` toggle)** dengan format mata uang tunggal **IDR (`Rp`)**.

---

## 2. Target Pengguna

### Klien Akhir (Guest & Logged-In Client)
Individu yang membutuhkan jasa makeup untuk acara spesifik (Bridal, Wisuda, Photoshoot, Party/Event) yang menginginkan:
- Transparansi harga paket tetap, estimasi durasi, dan ketersediaan jam secara instan tanpa negosiasi panjang.
- Kemudahan *multi-package booking* dalam satu tanggal acara (misalnya 1 paket pengantin dan 2 paket pendamping) dengan pilihan lokasi Studio atau Home Service.
- Fleksibilitas memesan langsung sebagai tamu (*guest checkout* dengan kode tiket `/track/[code]`) maupun masuk ke akun klien (`/dashboard`) untuk melacak riwayat order dan status verifikasi pembayaran.

### Nicha (Service Provider / Admin)
Pemilik bisnis sekaligus satu-satunya makeup artist yang membutuhkan dashboard operasional terpusat untuk:
- Memeriksa bukti transfer, menyetujui atau menolak pembayaran dengan alasan yang langsung tampil ke klien, serta memicu notifikasi email otomatis dan follow-up WhatsApp.
- Mengatur jam operasional harian (termasuk slot dini hari untuk wedding/wisuda), memblokir tanggal/jam cuti, mengelola katalog paket, serta memperbarui galeri Lookbook.

---

## 3. Arah Desain, Brand & Motion Architecture

Seluruh spesifikasi visual, token warna, tipografi, tata letak per section, dan aturan animasi didokumentasikan secara rinci di [DESIGN.md](DESIGN.md). Ringkasan kontrak desain yang mengikat implementasi:

- **Konsep Visual (*Editorial Atelier Ledger*):** Kanvas hangat berstruktur garis 1px dengan komposisi *split-frame hero*, *four-corner frame* yang rapi di desktop (`<= 72px`) dan terlipat ergonomis di mobile (`390px`), serta pemisahan layout antar-section yang tidak berulang.
- **Palet Warna (`[data-theme="light"]` default & `[data-theme="dark"]` Noho toggle):**
  - *Light Editorial:* Warm Ivory-Beige `#F7F2EC` (ground), Soft Linen `#EFE7DD` (surface), Dusty Blush-Pink `#F2D6D3` (tint aksen Make Up by Nicha), Charcoal Espresso `#1B1615` (ink utama), Crimson Berry-Red `#9E1F2E` (aksen utama & CTA), Muted Taupe `#5E514C`.
  - *Dark Architectural:* Deep Espresso-Noir `#120E0E` (ground), Elevated Charcoal `#1D1716` (surface), Deep Rose-Umber `#2B1D1E` (tint), Warm Bone-Beige `#F2EAE1` (ink utama), Luminous Rose-Crimson `#E05A68` (aksen CTA).
- **Tipografi:** `Switzer` sebagai display dan UI sans-serif utama, `Newsreader` *italic* terbatas hanya untuk kutipan editorial, serta `Geist Mono` (`tabular-nums`) untuk jam slot, kode tiket, dan nominal rupiah.
- **Sistem Motion & WebGL:**
  - Satu engine smooth scroll: `lenis/react` tersinkron ke `gsap.ticker` (`ScrollTrigger.update`, `lagSmoothing(0)`).
  - Animasi scroll, *SplitText* hero, *loader* singkat (`<= 1.8s`), dan *hover image preview* pada Lookbook dikelola oleh GSAP (`useGSAP` + `gsap.matchMedia()`); UI interaktif terpisah (drawer keranjang, step checkout, modal upload) memakai `motion/react` tanpa mencampur dua engine di subtree DOM yang sama.
  - Satu kanvas Three.js/WebGL terarah (`SilkPigmentCanvas`) di area hero dengan `THREE.Timer`, batas `dpr <= 2`, jeda otomatis saat *offscreen* atau tab tersembunyi, pembersihan memori (`dispose`), dan fallback gambar poster statis penuh pada perangkat lemah atau `prefers-reduced-motion: reduce`.
- **Standar Copy & Aksesibilitas:** Kontras minimal WCAG AA (`>= 4.5:1`), navigasi keyboard lengkap dengan *focus-visible*, nol penggunaan karakter em-dash/en-dash pada teks UI, dan konsistensi satu label CTA per niat aksi di seluruh halaman.

---

## 4. Fitur Utama & Alur Pengguna

### 4.1 Alur End-to-End Booking & Verifikasi Pembayaran

```mermaid
flowchart TD
    A["Buka Landing Page (ID / EN, Light / Dark)"] --> B["Jelajahi Lookbook Filterable & Katalog Paket"]
    B --> C["Tambah 1 atau Lebih Paket ke Keranjang (1 Sesi Acara)"]
    C --> D["Checkout: Pilih Studio atau Home Service + Tanggal & Slot Jam"]
    D --> E["Isi Data Klien, Catatan Kulit & Unggah Maks 3 Foto Referensi"]
    E --> F["Submit Order (Transaksi Atomik: Order + SlotHold 2 Jam)"]
    F --> G{"Akses Klien"}
    G -- "Guest" --> H["Halaman Tiket /track/NCHA-XXXXXX + Email Instruksi Bayar"]
    G -- "Logged In" --> I["Panel User /dashboard + /track/NCHA-XXXXXX"]
    H --> J["Transfer Lunas 100% (Bank/QRIS Statis) & Upload Bukti Bayar"]
    I --> J
    J --> K["Status: Waiting Verification (Masuk Antrean Panel Admin)"]
    K --> L{"Verifikasi Admin"}
    L -- "Mutasi Valid" --> M["Status: Verified / Paid (Slot Terkunci Permanen + Email)"]
    L -- "Bukti Ditolak" --> N["Status: Payment Rejected + Alasan (Re-upload di Panel User/Tiket)"]
    N --> J
    M --> O["Hari-H Selesai -> Status: Completed"]
```

### 4.2 Siklus Status Order & Penguncian Slot

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: "Checkout berhasil (SlotHold 2 jam dibuat)"
    PENDING_PAYMENT --> WAITING_VERIFICATION: "Klien mengunggah bukti transfer"
    PENDING_PAYMENT --> EXPIRED: "Melewati batas 2 jam tanpa bukti (SlotHold dilepas)"
    PENDING_PAYMENT --> CANCELLED: "Dibatalkan oleh klien atau admin"
    WAITING_VERIFICATION --> VERIFIED_PAID: "Admin verifikasi valid (SlotHold menjadi CONFIRMED)"
    WAITING_VERIFICATION --> PAYMENT_REJECTED: "Admin tolak bukti dengan catatan alasan"
    PAYMENT_REJECTED --> WAITING_VERIFICATION: "Klien unggah ulang bukti pembayaran"
    PAYMENT_REJECTED --> EXPIRED: "Batas waktu revisi habis (SlotHold dilepas)"
    VERIFIED_PAID --> COMPLETED: "Sesi makeup selesai dilaksanakan"
    VERIFIED_PAID --> CANCELLED: "Pembatalan khusus oleh admin (SlotHold dilepas)"
```

### 4.3 Rincian Fitur per Permukaan

1. **Halaman Publik & Landing Editorial (`/`, `/packages`, `/lookbook`, `/book`):**
   - *Split-Frame Hero* bilingual (`ID / EN`) dengan CTA konsisten (`Reservasi Jadwal` / `Book Session`).
   - *Lookbook Showcase* yang dapat difilter berdasarkan kategori gaya makeup (*Bridal, Soft Glam, Graduation, Editorial*) lengkap dengan preview interaktif.
   - *Katalog Paket Statis* berisi nama paket (ID/EN), deskripsi cakupan layanan, durasi pengerjaan (menit), harga tetap `IDR`, dan tombol tambah ke keranjang.
2. **Keranjang Multi-Paket & Kalkulator Slot Dinamis (`/book` + `CartDrawer`):**
   - Klien dapat menambahkan beberapa paket untuk **satu tanggal & sesi acara** (misalnya 1x Bridal Makeup + 2x Bridesmaid Makeup).
   - Sistem menjumlahkan total durasi seluruh paket + jeda persiapan (`bufferMinutes`) + jeda perjalanan (`travelBufferMinutes` jika memilih `Home Service`).
   - Daftar jam tersedia dihitung secara dinamis berdasarkan `WorkingSchedule` harian (mendukung jam subuh/dini hari untuk wedding atau wisuda), dikurangi `BlockedWindow` serta `SlotHold` yang masih aktif (`HELD` belum kedaluwarsa atau `CONFIRMED`).
   - Form checkout mengumpulkan nama, email, nomor WhatsApp, pilihan lokasi (`Studio` atau `Home Service` + alamat lengkap), catatan jenis kulit/alergi, dan unggahan maksimal **3 foto referensi makeup**.
3. **Pembayaran Lunas 100% & Panel User / Tracking (`/track/[code]`, `/dashboard`):**
   - Setelah submit checkout, klien memperoleh kode tiket unik (format `NCHA-XXXXXX`), batas waktu hold **2 jam**, serta instruksi rekening bank / QRIS statis.
   - Klien dapat langsung mengunggah bukti transfer (gambar bukti, nama pengirim, nomor referensi opsional) di halaman tracking atau dari Panel User `/dashboard` setelah login.
   - Jika klien awalnya checkout sebagai tamu lalu login/mendaftar dengan email terverifikasi yang sama, order dapat diklaim dan tampil di `/dashboard`.
   - Perubahan status dari admin (termasuk alasan penolakan apabila bukti buram/nominal kurang) tampil jelas di `/track/[code]` dan `/dashboard` agar klien dapat langsung mengunggah ulang bukti baru.
4. **Admin Panel Operasional (`/admin`):**
   - **Verifikasi Pembayaran (`/admin/orders`):** Daftar order dengan filter status (`PENDING_PAYMENT`, `WAITING_VERIFICATION`, `PAYMENT_REJECTED`, `VERIFIED_PAID`, `COMPLETED`, `EXPIRED`, `CANCELLED`), pratinjau bukti bayar via *signed URL*, aksi `Approve` (mengunci slot permanen) atau `Reject` (wajib isi catatan alasan), serta tombol 1-klik kirim pesan follow-up ke WhatsApp klien (`wa.me`).
   - **Manajemen Jadwal (`/admin/schedule`):** Pengaturan jam buka-tutup per hari (`WorkingSchedule`, termasuk slot pagi buta) dan pemblokiran tanggal/rentang jam (`BlockedWindow`) untuk cuti atau acara pribadi.
   - **Manajemen Paket & Lookbook (`/admin/packages`, `/admin/lookbook`):** CRUD paket harga tetap (ID/EN, harga IDR, durasi, buffer, status aktif) dan entri portofolio Lookbook.
5. **Notifikasi Email Otomatis (`Resend`):**
   - Email terkirim otomatis dalam bahasa pilihan order klien (`ID` atau `EN`) saat: (a) tiket order & instruksi bayar terbit, (b) pembayaran berhasil diverifikasi (`VERIFIED_PAID`), (c) bukti pembayaran ditolak beserta alasan dan tautan upload ulang (`PAYMENT_REJECTED`), dan (d) order selesai atau kedaluwarsa.

---

## 5. Batasan Scope (In-Scope MVP)

- Halaman publik editorial landing page, katalog paket statis, galeri Lookbook filterable, keranjang belanja multi-paket satu tanggal acara, dan checkout lengkap dengan intake foto referensi & pilihan lokasi Studio/Home Service.
- Kalkulasi slot waktu dinamis anti *double-booking* dengan mekanisme *auto-hold* 2 jam.
- Pembayaran lunas 100% via transfer bank/QRIS statis dengan upload bukti bayar dan verifikasi manual penuh oleh admin.
- Akses klien fleksibel: *guest tracking* (`/track/[code]`) dan *client panel* opsional (`/dashboard`).
- Admin dashboard untuk manajemen order, verifikasi bukti bayar, jadwal kerja, blokir tanggal/jam, katalog paket, dan lookbook.
- Antarmuka bilingual (`ID / EN` toggle), tema `Light / Dark` toggle, dan notifikasi email via Resend.

---

## 6. Non-Goals (Di Luar Scope MVP)

- **Payment Gateway Otomatis:** Tidak mengintegrasikan Midtrans, Xendit, atau verifikasi mutasi bank otomatis pada fase MVP.
- **Skema Pembayaran DP / Cicilan:** Hanya mendukung pembayaran lunas 100% per transaksi.
- **Multi-Tanggal dalam Satu Keranjang:** Satu transaksi checkout hanya berlaku untuk satu tanggal/sesi acara agar perhitungan blok waktu MUA tetap akurat.
- **Multi-Artist / Multi-Cabang:** Sistem hanya mengelola jadwal tunggal milik Nicha.
- **Kustomisasi Detail Produk Kosmetik:** Tidak ada pemilihan warna lipstik/eyeshadow per item paket; preferensi look disampaikan melalui catatan kulit dan unggahan foto referensi.
- **Ulasan Publik & Loyalty:** Tidak ada sistem poin, voucher berulang, atau form komentar/rating terbuka dari pengunjung.

---

## 7. Arsitektur Teknis & Stack Resmi

| Lapisan | Teknologi | Tanggung Jawab |
| :--- | :--- | :--- |
| **Framework & Bahasa** | Next.js (App Router), TypeScript (strict) | SSR/RSC untuk SEO, route handler API, Server Actions tervalidasi |
| **Styling & UI** | Tailwind CSS v4, token CSS custom properties | Sistem tema `Light / Dark`, grid arsitektural, konsistensi radius & kontras |
| **Motion & 3D** | `gsap`, `@gsap/react`, `lenis`, `motion`, `three` | Choreography scroll, SplitText, transisi UI drawer/modal, 1 shader hero |
| **Database & ORM** | Supabase PostgreSQL + Prisma (atau Drizzle ORM) | Penyimpanan relasional, transaksi atomik, constraint GIST anti *double-booking* |
| **Auth & Storage** | Supabase Auth + Supabase Storage (private buckets) | Login opsional klien, proteksi role Admin, bucket privat bukti bayar & foto referensi |
| **Validasi & Email** | Zod + Resend | Validasi payload client/server + pengiriman email transaksi bilingual |
| **Testing & QA** | Vitest + Playwright + `@axe-core/playwright` | Unit/integrasi logika slot & transaksi, E2E alur booking-admin, audit Awwwards/a11y |

---

## 8. Model Data & Keamanan Jadwal Anti-Double-Booking

### 8.1 Diagram Entitas Konsep

```mermaid
erDiagram
    User ||--o{ Order : places
    ServicePackage ||--o{ OrderItem : included_in
    Order ||--|{ OrderItem : contains
    Order ||--o| SlotHold : reserves
    Order ||--o{ PaymentProof : has
    Order ||--o{ ReferenceImage : attaches
    LookbookItem }o--|| ServicePackage : showcases

    User {
        string id PK
        string email UK
        string name
        string phone
        string role "CLIENT | ADMIN"
        datetime createdAt
    }
    ServicePackage {
        string id PK
        string slug UK
        string nameId
        string nameEn
        string category "BRIDAL | GRADUATION | EDITORIAL | PARTY"
        int priceIdr
        int durationMinutes
        int bufferMinutes
        string imageUrl
        boolean isActive
    }
    Order {
        string id PK
        string trackingCode UK
        string userId FK "nullable for guest"
        string locale "id | en"
        string customerName
        string customerEmail
        string customerPhone
        string serviceLocation "STUDIO | HOME_SERVICE"
        string serviceAddress "nullable"
        int travelBufferMinutes
        datetime slotStart
        datetime slotEnd
        int totalAmountIdr
        string skinNotes
        string status "PENDING_PAYMENT | WAITING_VERIFICATION | PAYMENT_REJECTED | VERIFIED_PAID | COMPLETED | CANCELLED | EXPIRED"
        datetime expiresAt
        datetime createdAt
    }
    OrderItem {
        string id PK
        string orderId FK
        string packageId FK
        int quantity
        int unitPriceIdr
        int unitDurationMinutes
    }
    SlotHold {
        string id PK
        string orderId FK
        datetime startAt
        datetime endAt
        string lockState "HELD | CONFIRMED | RELEASED"
        datetime expiresAt
    }
    PaymentProof {
        string id PK
        string orderId FK
        string storagePath
        string bankSenderName
        string referenceNumber
        string reviewStatus "PENDING | APPROVED | REJECTED"
        string adminNote
        datetime uploadedAt
        datetime reviewedAt
    }
    ReferenceImage {
        string id PK
        string orderId FK
        string storagePath
        int sortOrder
    }
    WorkingSchedule {
        int dayOfWeek PK "0-6"
        boolean isOpen
        string openTime "05:00"
        string closeTime "20:00"
    }
    BlockedWindow {
        string id PK
        datetime startAt
        datetime endAt
        string reason
    }
    LookbookItem {
        string id PK
        string titleId
        string titleEn
        string styleTag
        string imageUrl
        string packageId FK
        int sortOrder
    }
```

### 8.2 Mekanisme Transaksi & Keamanan Data

- **Anti-Double-Booking di Level Database:** Tabel `SlotHold` menggunakan PostgreSQL `btree_gist` dengan constraint eksklusi `EXCLUDE USING gist (tstzrange(start_at, end_at) WITH &&) WHERE (lock_state IN ('HELD', 'CONFIRMED'))`. Sebelum menyisipkan hold baru, transaksi melepaskan hold yang sudah kedaluwarsa (`lock_state = 'HELD' AND expires_at < now()`) sehingga dua request konkuren untuk jam bertumpuk tidak mungkin lolos bersamaan.
- **Keamanan Akses Guest Tracking:** Halaman `/track/[code]` memakai `trackingCode` acak non-sekuensial dan menyembunyikan informasi sensitif seperti alamat lengkap Home Service atau nomor HP penuh kecuali melewati verifikasi token email/tautan rahasia (*signed access token*) atau pemilik order yang sudah login.
- **Keamanan Upload & Admin Actions:** Semua unggahan bukti pembayaran dan foto referensi divalidasi tipe MIME (`image/jpeg`, `image/png`, `image/webp`) serta ukuran maksimal `5 MB`, disimpan di bucket privat Supabase Storage, dan hanya diakses lewat *short-lived signed URL* pada Server Components/Actions yang memeriksa kepemilikan order atau role `ADMIN`.

---

## 9. Kebutuhan Non-Fungsional & Acceptance Criteria

- **Performa Web:** Mobile LCP `< 2.5s`, CLS `< 0.05`, scroll stabil pada `60 fps` di desktop/ponsel modern, dan aset gambar menggunakan `next/image` dengan rasio aspek tetap.
- **Aksesibilitas (WCAG 2.1 AA):** Seluruh elemen interaktif memiliki *focus-visible*, rasio kontras teks dan tombol `>= 4.5:1` di mode Light maupun Dark, area sentuh tombol utama minimal `44x44px` di mobile, serta degradasi statis menyeluruh saat `prefers-reduced-motion: reduce`.
- **Reliabilitas Transaksi Booking:** Uji konkurensi membuktikan 2 checkout paralel untuk slot yang sama hanya menghasilkan 1 order sukses dan 1 respons konflik terstruktur tanpa merusak integritas tabel `SlotHold`.
- **Auditabilitas Operasional:** Setiap aksi verifikasi/penolakan bukti bayar mencatat timestamp `reviewedAt` dan catatan admin `adminNote` yang persisten serta langsung sinkron di Panel User dan halaman tracking tiket.
