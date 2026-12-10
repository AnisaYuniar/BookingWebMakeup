# Dokumentasi Fitur Panel User, Panel Admin, RBAC & Booking Flow

Dokumen ini merangkum implementasi pada branch `paneladmin` untuk web app **Make Up by Nicha** (`Next.js` 16 App Router + `Supabase`). Seluruh pengembangan berfokus pada pemisahan hak akses (**RBAC**), **Panel User**, **Panel Admin**, serta kelengkapan alur **Booking, Payment, dan Tracking** tanpa menambah package baru maupun mengubah file landing page.

## 1. Arsitektur RBAC & Pemisahan Perutean

Kontrol akses dijalankan berlapis di [src/proxy.ts](../src/proxy.ts) (konvensi middleware `Next.js` 16.5), [src/lib/auth/session.ts](../src/lib/auth/session.ts), dan aturan murni di [src/lib/auth/roles.ts](../src/lib/auth/roles.ts).

| Area / Rute | Akses yang Diizinkan | Perilaku Saat Tidak Memenuhi Syarat |
| :--- | :--- | :--- |
| `/`, `/lookbook`, `/packages`, `/about`, `/book`, `/track`, `/track/[code]` | Publik (Guest, `CLIENT`, `ADMIN`) | Terbuka dengan navbar dan footer publik penuh. |
| `/login` | Publik | Login & registrasi akun; setelah login `ADMIN` diarahkan ke `/admin` dan `CLIENT` ke `/dashboard` (mendukung `?next=` internal saja). |
| `/dashboard` | `CLIENT` dan `ADMIN` | Guest tanpa sesi diarahkan ke `/login?next=%2Fdashboard`. |
| `/admin`, `/admin/orders`, `/admin/schedule`, `/admin/packages`, `/admin/lookbook` | Khusus `ADMIN` | Guest diarahkan ke `/login?next=...`; user `CLIENT` dialihkan ke `/dashboard`. |

Pengamanan tambahan:
- **Layout Isolation:** [src/components/layout/SiteChrome.tsx](../src/components/layout/SiteChrome.tsx) di [src/app/layout.tsx](../src/app/layout.tsx) menyembunyikan `CornerNav`, `FooterFinale`, dan animasi loader/curtain landing page khusus saat pathname diawali `/admin` tanpa memindahkan struktur folder halaman publik.
- **Server Action Guard:** Seluruh mutasi admin di [src/app/actions/admin.ts](../src/app/actions/admin.ts) memanggil `assertAdmin()` dan memvalidasi input memakai `Zod` sebelum menulis ke database.
- **Role Check Konsisten:** `resolveUserRole()` memverifikasi role dari `app_metadata.role` dan tabel `"public"."User"`.

## 2. Fitur Panel User (`/dashboard`)

Diimplementasikan pada [src/app/dashboard/page.tsx](../src/app/dashboard/page.tsx), [src/components/user/UserDashboardClient.tsx](../src/components/user/UserDashboardClient.tsx), dan [src/app/actions/user.ts](../src/app/actions/user.ts):

- **Auto-Claim Order Tamu:** Saat user login ke `/dashboard` dengan email terverifikasi, order tamu (`userId = null`) dengan `customerEmail` yang sama otomatis dikaitkan ke akun tersebut.
- **Filter & Ringkasan Order:** Tab filter (`Semua`, `Perlu Upload`, `Diproses / Lunas`, `Riwayat`) lengkap dengan kode tiket, jadwal WIB, lokasi (`Studio` / `Home Service`), rincian item paket, dan total biaya IDR.
- **Batas Hold & Informasi Rekening:** Menampilkan waktu kedaluwarsa hold 2 jam untuk `PENDING_PAYMENT` serta daftar rekening bank / QRIS aktif.
- **Upload & Re-upload Bukti Pembayaran:** Klien dapat mengunggah gambar bukti transfer (`JPG`/`PNG`/`WEBP`, maksimal `5 MB`) ke bucket privat `payment-proofs`. Saat status `PAYMENT_REJECTED`, kotak catatan alasan penolakan dari admin tampil langsung di atas form upload ulang.

## 3. Fitur Panel Admin (`/admin/*`)

Dibangun di atas [src/app/admin/layout.tsx](../src/app/admin/layout.tsx) dan [src/components/admin/AdminShell.tsx](../src/components/admin/AdminShell.tsx) dengan tema Light/Dark dan toggle bilingual `ID / EN`:

- **Ringkasan Operasional (`/admin` — [src/app/admin/page.tsx](../src/app/admin/page.tsx)):** Metrik real-time jumlah order `Waiting Verification`, `Pending Payment`, jumlah jadwal terkonfirmasi hari ini, total pendapatan terverifikasi bulan berjalan, serta daftar antrean terbaru.
- **Verifikasi Order & Bukti Bayar (`/admin/orders` — [src/components/admin/AdminOrdersClient.tsx](../src/components/admin/AdminOrdersClient.tsx)):**
  - Filter per status dan pencarian berdasarkan kode tiket, nama, atau email klien.
  - Pratinjau foto bukti transfer dan maksimal 3 foto referensi makeup melalui *short-lived signed URL* (`600` detik) dari bucket privat Supabase Storage.
  - Aksi **`Approve & Kunci Slot`** (`Order` menjadi `VERIFIED_PAID` dan `SlotHold` menjadi `CONFIRMED`), **`Reject Bukti`** (wajib mengisi catatan alasan yang langsung tampil ke klien), **`Tandai Selesai`** (`COMPLETED`), dan **`Batalkan Order`** (`CANCELLED`, melepas `SlotHold` menjadi `RELEASED`).
  - Tombol 1-klik **WhatsApp** (`wa.me`) dengan nomor terformat otomatis (`62...`) dan pesan pra-isi kode tiket.
- **Manajemen Jadwal (`/admin/schedule` — [src/components/admin/AdminScheduleClient.tsx](../src/components/admin/AdminScheduleClient.tsx)):** Editor jam buka-tutup mingguan per hari (mendukung jam dini hari seperti `04:30` atau `05:00`) serta CRUD `BlockedWindow` untuk cuti atau blokir rentang waktu tertentu.
- **Manajemen Paket & Lookbook (`/admin/packages`, `/admin/lookbook`):** CRUD `ServicePackage` dan `LookbookItem` beserta toggle aktif/publikasi.

## 4. Kelengkapan Alur Booking, Payment & Tracking (`/book`, `/track/[code]`)

- **Kalkulator Slot Dinamis (`src/lib/booking/slot-engine.ts` & `/api/slots`):** Menghitung slot tersedia secara real-time berdasarkan `WorkingSchedule` harian, `BlockedWindow`, `SlotHold` aktif, total durasi multi-paket + buffer + `travelBufferMinutes` (`+30` menit untuk `HOME_SERVICE`), serta melepas hold yang sudah lewat 2 jam (`expireStaleHolds()`).
- **Upload Foto Referensi di `/book` ([src/app/api/bookings/route.ts](../src/app/api/bookings/route.ts)):** Klien dapat melampirkan maksimal 3 foto referensi (`JPG`/`PNG`/`WEBP`, maksimal `5 MB`) yang tersimpan di bucket privat `booking-references`.
- **Perbaikan UX Add-on Cepat ([src/components/pages/BookShellClient.tsx](../src/components/pages/BookShellClient.tsx)):** Item add-on di container **Tambah Add-on Cepat** otomatis berstatus `disabled` setelah dipilih agar tidak diklik berulang; penambahan atau pengurangan kuantitas dilakukan lewat stepper `- 1 +` di ringkasan keranjang.
- **Tracking & Upload Bukti Tamu (`/track/[code]` & `/api/bookings/proof`):** Mendukung link langsung `/track/NCHA-XXXXXX` (diteruskan ke `/book?code=...#track`), upload gambar bukti bayar langsung dari halaman tracking dengan verifikasi token akses atau email pemesan, serta penyamaran nomor HP dan alamat `Home Service` jika diakses tanpa token atau kepemilikan akun yang sah.

## 5. Daftar File Utama yang Ditambahkan / Disentuh

File landing page teman (`page.tsx`, `about`, `lookbook`, `packages`, `CornerNav.tsx`, `globals.css`, `dictionaries.ts`, `prisma/seed.mjs`) **tidak diubah**.

- **Auth & RBAC:** `src/proxy.ts`, `src/lib/auth/roles.ts`, `src/lib/auth/session.ts`, `src/components/layout/SiteChrome.tsx`, `src/app/layout.tsx`, `src/components/pages/LoginClient.tsx`
- **Panel User:** `src/app/dashboard/page.tsx`, `src/components/user/UserDashboardClient.tsx`, `src/app/actions/user.ts`
- **Panel Admin:** `src/app/admin/layout.tsx`, `src/app/admin/page.tsx`, `src/app/admin/orders/page.tsx`, `src/app/admin/schedule/page.tsx`, `src/app/admin/packages/page.tsx`, `src/app/admin/lookbook/page.tsx`, `src/components/admin/*`, `src/app/actions/admin.ts`
- **Booking, Slot & Tracking:** `src/lib/booking/slot-engine.ts`, `src/app/api/slots/route.ts`, `src/app/api/bookings/route.ts`, `src/app/api/bookings/proof/route.ts`, `src/app/api/bookings/track/route.ts`, `src/app/track/[code]/page.tsx`, `src/components/pages/BookShellClient.tsx`
- **Seeder, Dokumentasi & Test:** `scripts/seed-panels.mjs`, `docs/PANEL_ADMIN_USER_RBAC.md`, `docs/SEED_ACCOUNTS_AND_SCENARIOS.md`, `tests/unit/rbac.test.ts`, `tests/unit/slot-engine.test.ts`, `tests/e2e/panels-rbac.spec.ts`, `tests/e2e/brave.config.ts`

## 6. Menjalankan Lokal & Hasil Verifikasi

### Menjalankan Server Lokal

```powershell
cd "D:\Projek Pribadi\Joki TA\Panel Admin & User\BookingWebMakeup"
node .\node_modules\next\dist\bin\next dev -H 127.0.0.1 -p 4400
```

*(Catatan Windows: gunakan `node .\node_modules\...` atau hindari karakter `&` pada nama folder induk apabila menjalankan via `npm run` di `cmd.exe`.)*

### Perintah & Status Verifikasi

- `node .\node_modules\typescript\bin\tsc --noEmit` -> lulus (`0` error)
- `node .\node_modules\eslint\bin\eslint.js .` -> lulus (`0` error)
- `node .\node_modules\vitest\vitest.mjs run` -> `8` file, `26/26` unit test lulus
- `node .\node_modules\next\dist\bin\next build` -> lulus (`22` static pages + semua route dinamis `/admin/*`, `/dashboard`, `/track/[code]`, `/api/*`)
- `node .\node_modules\@playwright\test\cli.js test -c tests/e2e/brave.config.ts` -> E2E di **Brave** (`panels-rbac.spec.ts`) lulus (`4/4` alur utama + `1/1` uji responsif `390x844` & `360x640` dengan `0` horizontal overflow)
