# Alur Fitur Utama dan Peta Pembacaan Kode

Dokumen ini menunjukkan titik masuk setiap fitur, urutan file dan fungsi yang dijalankan, serta tempat data dibaca atau disimpan. Mulailah dari `src/app/` untuk menemukan rute, lalu ikuti komponen di `src/components/`, logika di `src/lib/`, dan operasi database di API route atau Server Action.

## Peta Lapisan

| Lapisan | Lokasi | Peran |
| --- | --- | --- |
| Rute dan layout | [`src/app/`](../src/app/) | Memilih halaman, memuat data server, dan memasang komponen. Folder `api/` menerima HTTP; folder `actions/` berisi Server Action. |
| UI | [`src/components/`](../src/components/) | Menampilkan halaman, menangani interaksi, memanggil API atau Server Action. |
| Aturan bisnis dan state | [`src/lib/`](../src/lib/) | Keranjang, slot, tiket, pembayaran, autentikasi, dan helper panel. |
| Konten storefront | [`src/data/`](../src/data/) | Paket dan lookbook statis yang dipakai halaman publik. |
| Akses Supabase | [`src/utils/supabase/`](../src/utils/supabase/) dan [`src/lib/supabase/admin.ts`](../src/lib/supabase/admin.ts) | Klien browser, klien server berbasis cookie, dan klien admin khusus server. |
| Model penyimpanan | [`prisma/schema.prisma`](../prisma/schema.prisma) dan [`prisma/sql/`](../prisma/sql/) | Struktur tabel, constraint slot, dan kolom bukti pembayaran. |

`src/app/layout.tsx` memasang `ThemeProvider` → `LocaleProvider` → `AuthProvider` → `CartProvider` → `SiteChrome`. Karena itu komponen client dapat memakai `useCart()`, `useAuth()`, dan `useLocale()`. `SiteChrome` memasang navigasi, drawer keranjang, dan `Motion` untuk rute storefront; rute panel mandiri memakai layoutnya sendiri. Untuk animasi, lanjutkan pembacaan dari [`src/components/Motion.tsx`](../src/components/Motion.tsx) ke [`src/engine/`](../src/engine/) dan [`src/motion/setup.ts`](../src/motion/setup.ts).

## Jelajah Paket, Lookbook, dan Keranjang

| Yang dibuka | Jalur pembacaan kode |
| --- | --- |
| Beranda `/` | [`src/app/page.tsx`](../src/app/page.tsx) → komponen di [`src/components/landing/`](../src/components/landing/) → data [`src/data/packages.ts`](../src/data/packages.ts), [`src/data/lookbook.ts`](../src/data/lookbook.ts), dan konten lain di `src/data/`. |
| Paket `/packages` | [`src/app/packages/page.tsx`](../src/app/packages/page.tsx) → `PackagesCatalogClient()` di [`src/components/pages/PackagesCatalogClient.tsx`](../src/components/pages/PackagesCatalogClient.tsx) → `servicePackages` dari `src/data/packages.ts`. |
| Lookbook `/lookbook` | [`src/app/lookbook/page.tsx`](../src/app/lookbook/page.tsx) → `LookbookCatalogClient()` di [`src/components/pages/LookbookCatalogClient.tsx`](../src/components/pages/LookbookCatalogClient.tsx) → `lookbookItems` dan `servicePackages` dari `src/data/`. |
| Detail lookbook `/lookbook/[slug]` | [`src/app/lookbook/[slug]/page.tsx`](../src/app/lookbook/%5Bslug%5D/page.tsx) → pilih `look` serta `pairedPackage` → `LookDetailClient()` di [`src/components/pages/LookDetailClient.tsx`](../src/components/pages/LookDetailClient.tsx). |

Saat pengunjung memilih paket, `addPackage()` dari `useCart()` dipanggil oleh halaman paket, lookbook, atau komponen beranda. Alurnya: `CartProvider.addPackage()` → `addCartItem()` → `writeCart()` → `localStorage` dengan key `nicha-cart` → `notifyListeners()` → UI keranjang dan halaman booking membaca ulang melalui `useCart()`. Implementasinya ada di [`src/lib/cart/cart-store.tsx`](../src/lib/cart/cart-store.tsx); hitungan harga, durasi, jumlah orang, serta aturan kuantitas ada di [`src/lib/cart/cart-logic.ts`](../src/lib/cart/cart-logic.ts). Drawer dirender oleh [`src/components/cart/CartDrawerHost.tsx`](../src/components/cart/CartDrawerHost.tsx) dan [`CartDrawer.tsx`](../src/components/cart/CartDrawer.tsx).

**Sumber data katalog saat ini:** halaman publik menggunakan `src/data/packages.ts` dan `src/data/lookbook.ts`. Panel admin mengubah tabel `ServicePackage` dan `LookbookItem`, sedangkan pembuatan order membaca `ServicePackage` aktif dari database jika tersedia. Jadi perubahan katalog di panel admin belum otomatis mengubah tampilan `/packages` atau `/lookbook`; periksa kedua jalur ini saat mengubah katalog.

## Autentikasi dan Proteksi Rute

1. Permintaan ke `/dashboard*` atau `/admin*` melewati `proxy()` di [`src/proxy.ts`](../src/proxy.ts). Fungsi ini membaca user Supabase dan role dari metadata atau tabel `User`, lalu memanggil `getProxyRedirect()` di [`src/lib/auth/roles.ts`](../src/lib/auth/roles.ts).
2. [`src/app/login/page.tsx`](../src/app/login/page.tsx) memanggil `getAuthContext()` dari [`src/lib/auth/session.ts`](../src/lib/auth/session.ts). User yang sudah masuk diarahkan dengan `getPostLoginPath()`; user lain melihat `LoginClient()`.
3. Untuk masuk, `LoginClient()` di [`src/components/pages/LoginClient.tsx`](../src/components/pages/LoginClient.tsx) mengirim form ke `signInAction()` di [`src/app/actions/auth.ts`](../src/app/actions/auth.ts). Action memvalidasi kredensial, memanggil `supabase.auth.signInWithPassword()`, membaca role tabel `User`, lalu melakukan `redirect()`.
4. Untuk daftar, `LoginClient.handleSubmit()` memanggil `supabase.auth.signUp()` lewat [`src/utils/supabase/client.ts`](../src/utils/supabase/client.ts). Setelah sesi tersedia, client menuju jalur hasil `getPostLoginPath()`.
5. Halaman server tetap mengecek akses: `requireUser()` pada dashboard, `requireAdmin()` pada layout admin, dan `assertAdmin()` pada setiap Server Action admin. Ketiganya memakai `getAuthContext()` dan klien Supabase server dari [`src/utils/supabase/server.ts`](../src/utils/supabase/server.ts).

Role yang dikenali adalah `CLIENT` dan `ADMIN`. Kode dan aturan pengalihan ada di `src/lib/auth/roles.ts`; jangan mengandalkan tampilan menu sebagai pemeriksaan izin.

## Reservasi: Keranjang ke Slot dan Tiket

```text
/book
  → BookPage() [src/app/book/page.tsx]
  → getAuthContext() → BookPanelLayout (CLIENT) / GuestCheckoutLayout (tamu)
  → BookShellClient() [src/components/pages/BookShellClient.tsx]
  → useCart() + computeEffectiveBlockMinutes() + getBookingDateBounds()
  → GET /api/slots → getAvailableSlotsForDate() → computeAvailableSlots()
  → handleCreateSchedule() → POST /api/bookings
  → POST() → validasi cart, tanggal, ketersediaan → Order + OrderItem + SlotHold
  → checkout.href: /dashboard/payment/[code] atau /guest/payment/[code]
```

1. `BookPage()` di [`src/app/book/page.tsx`](../src/app/book/page.tsx) memilih tampilan akun atau tamu. Parameter lama `?code=` diarahkan melalui `getAccountTicketDestination()` atau `LegacyBookRedirect()`.
2. `BookShellClient()` di [`src/components/pages/BookShellClient.tsx`](../src/components/pages/BookShellClient.tsx) membaca keranjang, menerima data pemesan dan foto referensi, serta menghitung durasi blok. `getBookingDateBounds()` membatasi tanggal dari besok sampai satu bulan kalender ke depan dalam WIB. `computeEffectiveBlockMinutes()` menambahkan jeda 60 menit dan, untuk `HOME_SERVICE`, waktu perjalanan 30 menit.
3. Saat tanggal, durasi, atau jumlah orang berubah, komponen memanggil `GET /api/slots`. `GET()` di [`src/app/api/slots/route.ts`](../src/app/api/slots/route.ts) memvalidasi query lalu memanggil `getAvailableSlotsForDate()` di [`src/lib/booking/slot-engine.ts`](../src/lib/booking/slot-engine.ts). Fungsi itu membaca `WorkingSchedule`, `BlockedWindow`, `SlotHold`, `OrderItem`, dan `ServicePackage`; `computeAvailableSlots()` menghapus jam yang bertabrakan. Kuota hariannya maksimal lima orang layanan utama.
4. `handleCreateSchedule()` mengirim JSON atau `multipart/form-data` bila ada foto referensi ke `POST /api/bookings`. `POST()` di [`src/app/api/bookings/route.ts`](../src/app/api/bookings/route.ts) memvalidasi ulang semua input, memakai katalog `ServicePackage` aktif bila tersedia, menghitung ulang harga dan durasi, lalu mengecek slot sekali lagi. Validasi client hanya memberi umpan balik awal; hasil server menentukan apakah order dibuat.
5. Jika tersedia, route membuat kode tiket dan hash token akses tamu, lalu menulis `Order` (`PENDING_PAYMENT`), `OrderItem`, `SlotHold` (`HELD`), foto ke bucket `booking-references` beserta `ReferenceImage`, dan `OrderStatusHistory`. `prisma/sql/0001_slot_hold_exclusion.sql` adalah constraint database untuk mencegah slot bertumpuk saat dua permintaan bersamaan.
6. Respons `checkout.href` menentukan halaman berikutnya. Akun klien terhubung melalui `Order.userId`; tamu menerima token rahasia dan URL pembayaran yang memuat token. Setelah navigasi, `GuestTicketClient()` menyimpan token dari URL ke `sessionStorage`. Masa tahan slot awal adalah dua jam.

`expireStaleHolds()` di `src/lib/booking/slot-engine.ts` dipanggil ketika membuat booking: hold `HELD` kedaluwarsa untuk order yang masih `PENDING_PAYMENT` atau `PAYMENT_REJECTED` dilepas, dan order ditandai `EXPIRED`. `GET /api/slots` juga mengabaikan hold `HELD` yang sudah kedaluwarsa saat menghitung jam.

## Pembayaran dan Verifikasi Admin

```text
/guest/payment/[code] atau /dashboard/payment/[code]
  → GuestTicketClient() / AccountPaymentClient()
  → PaymentCheckout.submit()
  → POST /api/bookings/proof
  → PaymentProof + bucket payment-proofs + Order(WAITING_VERIFICATION)
  → /admin/orders → AdminOrdersClient.handleVerify()
  → verifyPaymentAction() → Order + PaymentProof + SlotHold + OrderStatusHistory
```

- Halaman tamu di [`src/app/guest/payment/[code]/page.tsx`](../src/app/guest/payment/%5Bcode%5D/page.tsx) memakai `GuestTicketClient()` untuk membaca tiket dengan token. Halaman akun di [`src/app/dashboard/payment/[code]/page.tsx`](../src/app/dashboard/payment/%5Bcode%5D/page.tsx) memeriksa pemilik order, membangun tiket lewat `buildBookingTicket()`, lalu merender [`AccountPaymentClient.tsx`](../src/components/booking/AccountPaymentClient.tsx). Keduanya memakai [`PaymentCheckout.tsx`](../src/components/booking/PaymentCheckout.tsx).
- `PaymentCheckout.submit()` mengirim metode bayar, skema `DP_50` atau `FULL`, nama pengirim, dan file bukti. `POST()` di [`src/app/api/bookings/proof/route.ts`](../src/app/api/bookings/proof/route.ts) mengecek token tamu atau pemilik akun, status dan masa berlaku hold, lalu mengunggah file ke bucket `payment-proofs`. Setelah `PaymentProof` tersimpan, status `Order` menjadi `WAITING_VERIFICATION` dan riwayat dicatat.
- Nominal awal dihitung oleh `calculatePayableNow()`. Pilihan skema dan nominal disisipkan ke `Order.skinNotes` oleh `encodeSkinNotesWithPayment()` dan dibaca kembali oleh `parsePaymentMeta()` di [`src/lib/booking/payment-scheme.ts`](../src/lib/booking/payment-scheme.ts). Kolom rincian bukti ada pada [`prisma/sql/0002_payment_proof_selection.sql`](../prisma/sql/0002_payment_proof_selection.sql).
- [`src/app/admin/orders/page.tsx`](../src/app/admin/orders/page.tsx) memuat order, item, bukti, dan foto referensi, lalu membuat signed URL untuk file. [`AdminOrdersClient.tsx`](../src/components/admin/AdminOrdersClient.tsx) memanggil `verifyPaymentAction()` di [`src/app/actions/admin.ts`](../src/app/actions/admin.ts). Jika disetujui: bukti `APPROVED`, order `VERIFIED_PAID`, hold `CONFIRMED`. Jika ditolak: bukti `REJECTED`, order `PAYMENT_REJECTED`, dan tenggat order serta hold `HELD` diperpanjang dua jam untuk unggah ulang.
- `AdminOrdersClient` juga memanggil `updateOrderStatusAction()` untuk `COMPLETED` atau `CANCELLED`. Pembatalan melepas hold (`RELEASED`); kedua perubahan mencatat `OrderStatusHistory`.

Ringkasan transisi utama: `PENDING_PAYMENT` → `WAITING_VERIFICATION` → `VERIFIED_PAID` → `COMPLETED`. Cabang penolakan: `WAITING_VERIFICATION` → `PAYMENT_REJECTED` → unggah ulang → `WAITING_VERIFICATION`. Cabang kedaluwarsa atau pembatalan berakhir pada `EXPIRED` atau `CANCELLED`.

## Pelacakan Tiket dan Dashboard Klien

- `/track` dimulai di [`src/app/track/page.tsx`](../src/app/track/page.tsx). `GuestTrackSearch()` di [`src/components/booking/GuestTicketClient.tsx`](../src/components/booking/GuestTicketClient.tsx) mengarahkan kode ke `/track/[code]`.
- [`src/app/track/[code]/page.tsx`](../src/app/track/%5Bcode%5D/page.tsx) lebih dulu memanggil `getAccountTicketDestination()`. Jika akun terverifikasi memiliki tiket, halaman mengarah ke dashboard. Jika tidak, `GuestTicketClient()` memanggil `GET /api/bookings/track?code=` untuk status ringkas; jika ada token, client memanggil `POST /api/bookings/track` untuk detail.
- Kedua handler ada di [`src/app/api/bookings/track/route.ts`](../src/app/api/bookings/track/route.ts). `GET()` hanya mengembalikan kode dan status. `POST()` membandingkan hash token tamu atau `Order.userId` dengan sesi login, lalu memanggil `buildBookingTicket()` di [`src/lib/booking/ticket-reader.ts`](../src/lib/booking/ticket-reader.ts) untuk menggabungkan `Order`, `OrderItem`, `OrderStatusHistory`, paket, dan metode bayar.
- `GuestTicketClient()` mengambil token dari query URL, menyimpannya sebagai `nicha-token-<code>` di `sessionStorage`, lalu menghapus token dari URL yang tampak. Tautan rahasia dapat disalin dari halaman tiket. Kode saja tidak membuka detail pembayaran.
- [`src/app/dashboard/page.tsx`](../src/app/dashboard/page.tsx) memanggil `requireUser()`, mengklaim order tamu dengan email yang sama **hanya setelah email akun terverifikasi** melalui `claimGuestTicketIfVerified()`, lalu membaca order, item, bukti, riwayat, metode bayar, dan katalog untuk [`UserDashboardClient.tsx`](../src/components/user/UserDashboardClient.tsx). Fungsi klaim ada di [`src/lib/booking/claim-guest-ticket.ts`](../src/lib/booking/claim-guest-ticket.ts). Dashboard menampilkan status dan membawa order yang masih perlu dibayar ke `/dashboard/payment/[code]`.

## Pengelolaan Admin

`src/app/admin/layout.tsx` memanggil `requireAdmin()` sebelum menampilkan panel. Tiap halaman di bawah ini membaca tabel lewat `getSupabaseAdmin()`, menyerahkan data ke komponen client, lalu komponen memanggil Server Action di `src/app/actions/admin.ts`. Setiap action memanggil `assertAdmin()` lagi sebelum menulis data.

| Fitur | Rute → komponen → fungsi penulis → tabel |
| --- | --- |
| Order dan verifikasi | [`admin/orders/page.tsx`](../src/app/admin/orders/page.tsx) → [`AdminOrdersClient`](../src/components/admin/AdminOrdersClient.tsx) → `verifyPaymentAction()` / `updateOrderStatusAction()` → `Order`, `PaymentProof`, `SlotHold`, `OrderStatusHistory`. |
| Jadwal dan blokir | [`admin/schedule/page.tsx`](../src/app/admin/schedule/page.tsx) → [`AdminScheduleClient`](../src/components/admin/AdminScheduleClient.tsx) → `updateWorkingScheduleAction()` / `createBlockedWindowAction()` / `deleteBlockedWindowAction()` → `WorkingSchedule`, `BlockedWindow`. Perubahan ini dipakai `getAvailableSlotsForDate()`. |
| Paket | [`admin/packages/page.tsx`](../src/app/admin/packages/page.tsx) → [`AdminPackagesClient`](../src/components/admin/AdminPackagesClient.tsx) → `upsertPackageAction()` / `togglePackageActiveAction()` → `ServicePackage`. |
| Lookbook | [`admin/lookbook/page.tsx`](../src/app/admin/lookbook/page.tsx) → [`AdminLookbookClient`](../src/components/admin/AdminLookbookClient.tsx) → `upsertLookbookAction()` / `toggleLookbookPublishedAction()` → `LookbookItem`. |

[`src/app/admin/page.tsx`](../src/app/admin/page.tsx) membaca ringkasan order, paket, dan jadwal untuk dashboard admin. Fungsi penulis di `src/app/actions/admin.ts` memanggil `revalidatePath()` untuk menyegarkan halaman terkait setelah perubahan.

## Titik Masuk untuk Mengubah Perilaku

| Kebutuhan | File awal yang perlu dibaca |
| --- | --- |
| Mengubah aturan harga, kuantitas, atau jumlah orang | [`src/lib/cart/cart-logic.ts`](../src/lib/cart/cart-logic.ts), lalu [`src/app/api/bookings/route.ts`](../src/app/api/bookings/route.ts). |
| Mengubah jam, benturan, atau rentang tanggal | [`src/lib/booking/slot-engine.ts`](../src/lib/booking/slot-engine.ts), [`src/app/api/slots/route.ts`](../src/app/api/slots/route.ts), dan constraint di [`prisma/sql/0001_slot_hold_exclusion.sql`](../prisma/sql/0001_slot_hold_exclusion.sql). |
| Mengubah status tiket atau alur pembayaran | [`src/app/api/bookings/proof/route.ts`](../src/app/api/bookings/proof/route.ts), [`src/app/actions/admin.ts`](../src/app/actions/admin.ts), [`src/lib/booking/ticket-reader.ts`](../src/lib/booking/ticket-reader.ts). |
| Mengubah akses akun dan admin | [`src/proxy.ts`](../src/proxy.ts), [`src/lib/auth/session.ts`](../src/lib/auth/session.ts), [`src/lib/auth/roles.ts`](../src/lib/auth/roles.ts). |
| Mengubah tampilan katalog publik | [`src/data/packages.ts`](../src/data/packages.ts), [`src/data/lookbook.ts`](../src/data/lookbook.ts), dan komponen di `src/components/pages/`. |

Untuk pengujian perilaku yang sudah ada, mulai dari [`tests/unit/`](../tests/unit/) untuk aturan cart, slot, auth, booking, dan pembayaran; lanjutkan ke [`tests/e2e/booking-flow.spec.ts`](../tests/e2e/booking-flow.spec.ts) dan [`tests/e2e/panels-rbac.spec.ts`](../tests/e2e/panels-rbac.spec.ts) untuk alur browser.
