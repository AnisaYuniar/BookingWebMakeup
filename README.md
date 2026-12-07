# BookingWebMakeup

Web app pemesanan jasa makeup profesional untuk **Make Up by Nicha** dengan sistem antrean jadwal anti *double-booking*, tracking tiket tamu dan panel klien, serta verifikasi pembayaran manual melalui panel admin.

## Dokumentasi Proyek

- [Product Requirements Document](PRD.md) (`PRD.md`): Lingkup produk, alur user dan admin, arsitektur fullstack, model data relasional, dan kriteria penerimaan MVP.
- [Design DNA & Art Direction](DESIGN.md) (`DESIGN.md`): Sistem token warna Light/Dark (`Make Up by Nicha x Merah-Beige`), tipografi, komposisi landing page terinspirasi **Sonder Tattoo London** dan **Noho**, serta spesifikasi GSAP, Lenis, dan Three.js.
- [Task Breakdown & Milestones](TASK.md) (`TASK.md`): Pemisahan track pembuatan antara Shared Foundation, Public Landing, Booking & Panel User, serta Panel Admin lengkap dengan sub-task dan milestone.
- [Repository Guidelines](AGENTS.md) (`AGENTS.md`): Konvensi penulisan dokumen, struktur repositori, dan prosedur verifikasi perubahan.

## Status & Rencana Struktur Repositori

Saat ini repositori masih berada pada tahap spesifikasi dan perencanaan sebelum scaffolding aplikasi (`Phase 2`). Setelah implementasi dimulai, struktur kode akan mengikuti rencana berikut:

- `src/`: Kode aplikasi `Next.js` App Router (`TypeScript`), komponen UI/motion, logika kalkulator slot dinamis, dan server actions.
- `prisma/` (atau `src/db/`): Skema database `PostgreSQL` (Supabase) dan migrasi constraint anti *double-booking*.
- `tests/`: Pengujian unit/integrasi (`Vitest`) dan end-to-end/visual QA (`Playwright` + `@axe-core/playwright`).

Belum ada server lokal, build command, atau test runner yang dikonfigurasi hingga scaffolding `Phase 2` dijalankan.

## Verifikasi Dokumen

Jalankan perintah berikut setelah menyunting dokumen untuk memastikan tidak ada kesalahan spasi atau format:

```powershell
git diff --check
```
