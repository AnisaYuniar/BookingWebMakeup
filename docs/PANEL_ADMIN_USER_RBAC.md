# Dokumentasi Panel User, Panel Admin & RBAC

Dokumen ini menjelaskan cara kerja pemisahan hak akses (RBAC), rute Panel User dan Panel Admin, cara menjalankan seeder semua kondisi, serta skenario pengujian pada branch `paneladmin` tanpa mengubah halaman landing page.

## 1. Arsitektur RBAC & Perutean

Pemisahan hak akses dijalankan secara berlapis pada [src/proxy.ts](../src/proxy.ts), [src/lib/auth/session.ts](../src/lib/auth/session.ts), dan aturan murni [src/lib/auth/roles.ts](../src/lib/auth/roles.ts):

| Area / Rute | Akses yang Diizinkan | Perilaku Jika Tidak Memenuhi Syarat |
| :--- | :--- | :--- |
| `/`, `/lookbook`, `/packages`, `/about`, `/book`, `/track` | Publik (Guest, `CLIENT`, `ADMIN`) | Tetap terbuka dengan chrome publik penuh. |
| `/login` | Publik | Setelah login berhasil: `ADMIN` diarahkan ke `/admin`, `CLIENT` diarahkan ke `/dashboard` (mendukung parameter `?next=`, dibatasi path internal). |
| `/dashboard` | `CLIENT` dan `ADMIN` (wajib login) | Guest diarahkan ke `/login?next=%2Fdashboard`. |
| `/admin`, `/admin/orders`, `/admin/schedule`, `/admin/packages`, `/admin/lookbook` | Khusus `ADMIN` | Guest diarahkan ke `/login?next=...`; user `CLIENT` dialihkan ke `/dashboard`. |

Catatan tambahan:
- Seluruh Server Actions di [src/app/actions/admin.ts](../src/app/actions/admin.ts) memanggil `assertAdmin()` di server sebelum melakukan mutasi data.
- [src/components/layout/SiteChrome.tsx](../src/components/layout/SiteChrome.tsx) menyembunyikan navbar, footer, dan loader/curtain landing page khusus saat pathname diawali `/admin` tanpa memindahkan folder halaman publik.

## 2. Menjalankan Seeder Semua Kondisi

Seeder panel tersedia di [scripts/seed-panels.mjs](../scripts/seed-panels.mjs) menggunakan `@supabase/supabase-js` dan kredensial `.env` (tanpa menambah package baru maupun mengubah `prisma/seed.mjs`).

```powershell
cd "D:\Projek Pribadi\Joki TA\Panel Admin & User\BookingWebMakeup"
node .\scripts\seed-panels.mjs
```

Script bersifat idempoten (aman dijalankan ulang) dan menyiapkan:

### Akun Demo Siap Pakai

| Role | Email | Password | Akses |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `admin@makeupbynicha.com` | `NichaAdmin123!` | `/admin/*` dan `/dashboard` |
| `CLIENT` | `salsa.client@makeupbynicha.com` | `NichaClient123!` | `/dashboard` (memiliki `NCHA-SEED01`..`07` + auto-claim `NCHA-SEED09`) |
| `CLIENT` | `nadia.client@makeupbynicha.com` | `NichaClient123!` | `/dashboard` (memiliki `NCHA-SEED08` untuk uji isolasi antar user) |

### Data Dummy Semua Kondisi Order

| Kode Tiket | Pemilik | Status | Kondisi yang Diuji |
| :--- | :--- | :--- | :--- |
| `NCHA-SEED01` | Salsa (`CLIENT`) | `PENDING_PAYMENT` | Countdown batas hold 2 jam + form upload bukti bayar pertama. |
| `NCHA-SEED02` | Salsa (`CLIENT`) | `WAITING_VERIFICATION` | `HOME_SERVICE` + alamat + 2 foto referensi + bukti transfer (`PENDING`) siap di-Approve/Reject di `/admin/orders`. |
| `NCHA-SEED03` | Salsa (`CLIENT`) | `PAYMENT_REJECTED` | Menampilkan kotak alasan penolakan dari admin + form upload ulang bukti bayar di `/dashboard`. |
| `NCHA-SEED04` | Salsa (`CLIENT`) | `VERIFIED_PAID` | Jadwal hari ini (`SlotHold: CONFIRMED`) yang mengisi metrik **Jadwal Hari Ini** dan **Pendapatan Bulan Ini** di `/admin`. |
| `NCHA-SEED05` | Salsa (`CLIENT`) | `COMPLETED` | Riwayat order selesai. |
| `NCHA-SEED06` | Salsa (`CLIENT`) | `CANCELLED` | Order batal (`SlotHold: RELEASED`). |
| `NCHA-SEED07` | Salsa (`CLIENT`) | `EXPIRED` | Hold kedaluwarsa (`SlotHold: RELEASED`). |
| `NCHA-SEED08` | Nadia (`CLIENT`) | `WAITING_VERIFICATION` | Uji isolasi: tidak muncul di dashboard Salsa, tetapi muncul di `/admin/orders`. |
| `NCHA-SEED09` | Guest (email Salsa) | `PENDING_PAYMENT` | Uji klaim order tamu: otomatis berpindah ke dashboard Salsa saat Salsa membuka `/dashboard`. |

Selain order di atas, seeder juga menambahkan 1 `BlockedWindow` (`blk-seed-cuti`) untuk pengujian menu `/admin/schedule`.

## 3. Panduan Uji Manual di Browser

1. Jalankan server dev:
   ```powershell
   node .\node_modules\next\dist\bin\next dev -H 127.0.0.1 -p 4400
   ```
2. Login sebagai `salsa.client@makeupbynicha.com` di `http://127.0.0.1:4400/login`:
   - Pastikan langsung masuk `/dashboard` dan melihat order `NCHA-SEED01`..`07` serta `NCHA-SEED09` (auto-claim), tetapi **tidak** melihat `NCHA-SEED08`.
   - Coba akses `http://127.0.0.1:4400/admin` -> harus ditolak dan dikembalikan ke `/dashboard`.
   - Uji upload ulang bukti transfer pada `NCHA-SEED03` (`PAYMENT_REJECTED`) -> status berubah ke `WAITING_VERIFICATION`.
3. Keluar lalu login sebagai `admin@makeupbynicha.com`:
   - Pastikan langsung masuk `/admin` dan metrik ringkasan terisi.
   - Buka `/admin/orders`: periksa preview signed URL bukti bayar & foto referensi pada `NCHA-SEED02` atau `NCHA-SEED08`, lalu uji **Approve** atau **Reject** (wajib isi alasan) dan tombol **WhatsApp**.
   - Buka `/admin/schedule`, `/admin/packages`, dan `/admin/lookbook` untuk menguji pengelolaan jadwal dan katalog.

## 4. Verifikasi Kode

```powershell
node .\node_modules\typescript\bin\tsc --noEmit
node .\node_modules\vitest\vitest.mjs run
node .\node_modules\eslint\bin\eslint.js .
node .\node_modules\next\dist\bin\next build
```
