# Akun Seed Demo & Skenario Uji Panel (Make Up by Nicha)

Dokumen ini berisi daftar akun demo, data order semua kondisi status, serta panduan cepat pengujian fitur untuk dibagikan ke tim.

## 1. Cara Menjalankan Seeder

Seeder tersedia di [scripts/seed-panels.mjs](../scripts/seed-panels.mjs) menggunakan `@supabase/supabase-js` dan membaca konfigurasi dari `.env` / `.env.local` (tanpa mengubah `prisma/seed.mjs`).

```powershell
cd "D:\Projek Pribadi\Joki TA\Panel Admin & User\BookingWebMakeup"
node .\scripts\seed-panels.mjs
```

Catatan penting:
- Script bersifat **idempoten** (aman dijalankan berulang kali untuk mereset data demo `NCHA-SEED01`..`09` tanpa menghapus order asli buatan user).
- Pastikan `SUPABASE_URL` (atau `NEXT_PUBLIC_SUPABASE_URL`) dan `SUPABASE_SECRET_KEY` sudah terisi di `.env`.

## 2. Daftar Akun Demo Siap Pakai

| Role | Email | Password | Hak Akses & Tujuan Uji |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `admin@makeupbynicha.com` | `NichaAdmin123!` | Akses penuh `/admin/*` (verifikasi bayar, jadwal, paket, lookbook) dan `/dashboard`. |
| `CLIENT` | `salsa.client@makeupbynicha.com` | `NichaClient123!` | Akses `/dashboard` untuk order `NCHA-SEED01` s.d. `NCHA-SEED07` + auto-claim `NCHA-SEED09`. Ditolak dari `/admin/*`. |
| `CLIENT` | `nadia.client@makeupbynicha.com` | `NichaClient123!` | Akses `/dashboard` hanya untuk `NCHA-SEED08` (untuk uji isolasi data antar klien). |

## 3. Matriks Data Dummy Semua Kondisi Order

Seeder membuat 9 order (`NCHA-SEED01` s.d. `NCHA-SEED09`), gambar contoh pada private bucket (`payment-proofs` & `booking-references`), serta 1 `BlockedWindow` (`blk-seed-cuti`).

| Kode Tiket | Pemilik | Status | Lokasi | Skenario yang Diuji |
| :--- | :--- | :--- | :--- | :--- |
| `NCHA-SEED01` | Salsa (`CLIENT`) | `PENDING_PAYMENT` | `STUDIO` | Countdown batas hold 2 jam + form upload bukti transfer pertama + 1 foto referensi. |
| `NCHA-SEED02` | Salsa (`CLIENT`) | `WAITING_VERIFICATION` | `HOME_SERVICE` | Alamat Home Service + 2 foto referensi + bukti transfer (`PENDING`) siap di-Approve/Reject di `/admin/orders`. |
| `NCHA-SEED03` | Salsa (`CLIENT`) | `PAYMENT_REJECTED` | `STUDIO` | Kotak **Alasan Penolakan Admin** tampil di `/dashboard` beserta form upload ulang bukti bayar. |
| `NCHA-SEED04` | Salsa (`CLIENT`) | `VERIFIED_PAID` | `STUDIO` | Jadwal hari ini (`SlotHold: CONFIRMED`) yang mengisi metrik **Jadwal Hari Ini** dan **Pendapatan Bulan Ini** di `/admin`. |
| `NCHA-SEED05` | Salsa (`CLIENT`) | `COMPLETED` | `STUDIO` | Riwayat order yang sudah selesai dilaksanakan. |
| `NCHA-SEED06` | Salsa (`CLIENT`) | `CANCELLED` | `HOME_SERVICE` | Order dibatalkan (`SlotHold: RELEASED`). |
| `NCHA-SEED07` | Salsa (`CLIENT`) | `EXPIRED` | `STUDIO` | Hold 2 jam kedaluwarsa (`SlotHold: RELEASED`). |
| `NCHA-SEED08` | Nadia (`CLIENT`) | `WAITING_VERIFICATION` | `STUDIO` | Uji isolasi RBAC: **tidak** terlihat di dashboard Salsa, tetapi muncul di `/admin/orders`. |
| `NCHA-SEED09` | Guest (email Salsa) | `PENDING_PAYMENT` | `STUDIO` | Uji auto-claim order tamu: otomatis muncul di `/dashboard` saat Salsa login. |

Data tambahan:
- **`BlockedWindow` (`blk-seed-cuti`):** Memblokir tanggal H+10 (`05:00 - 20:00` WIB) dengan alasan *"Cuti Acara Keluarga (Seed Demo)"*, tampil di `/admin/schedule` dan otomatis tidak bisa dipilih pada `/book`.

## 4. Checklist Uji Cepat untuk Tim

1. **Uji Client & RBAC (`salsa.client@makeupbynicha.com`):**
   - Login di `/login` -> pastikan otomatis diarahkan ke `/dashboard`.
   - Cek bahwa `NCHA-SEED01`..`07` dan `NCHA-SEED09` muncul, sedangkan `NCHA-SEED08` tidak muncul.
   - Buka URL `/admin` secara manual -> pastikan ditolak dan dikembalikan ke `/dashboard`.
   - Upload bukti gambar pada `NCHA-SEED01` atau upload ulang pada `NCHA-SEED03` -> status berubah ke `WAITING_VERIFICATION`.
2. **Uji Admin (`/admin/*`, `admin@makeupbynicha.com`):**
   - Login di `/login` -> pastikan otomatis diarahkan ke `/admin` dan angka ringkasan terisi.
   - Buka `/admin/orders` -> klik thumbnail bukti bayar & foto referensi (`signed URL`), coba **Reject Bukti** (wajib isi alasan) dan **Approve & Kunci Slot**, lalu cek tombol **WhatsApp**.
   - Buka `/admin/schedule`, `/admin/packages`, dan `/admin/lookbook` untuk menguji edit jadwal, blokir cuti, paket, dan lookbook.
3. **Uji Guest Booking & Tracking (Tanpa Login):**
   - Logout -> tambah paket & add-on di `/packages` atau `/book` -> pastikan tombol add-on yang sudah dipilih menjadi nonaktif (penambahan qty lewat `- 1 +`).
   - Pilih tanggal, slot jam dinamis, unggah foto referensi, lalu submit -> buka `/track/NCHA-...` dan uji upload bukti transfer tamu.
