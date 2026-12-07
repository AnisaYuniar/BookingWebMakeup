# DESIGN.md: Make Up by Nicha Design DNA & Art Direction

Dokumen ini menjadi sumber kebenaran tunggal untuk sistem visual, tipografi, tata letak, gerakan (*motion*), dan *WebGL shader* pada web app **Make Up by Nicha**, selaras dengan [PRD.md](PRD.md).

---

## 1. Concept Card

- **Idea:** *Editorial Atelier Ledger*: situs bekerja layaknya buku rias dan lembar kontak studio butik yang tegas secara arsitektural sekaligus hangat dalam ritual konsultasi klien.
- **Metaphor:** Sapuan pigmen sutera merah-rose di atas kertas linen beige hangat yang ditata di atas grid garis tipis 1px.
- **Signature Moment:** *Split-Frame Hero* (`Noho`-inspired) dengan tipografi display editorial di sisi kiri dan kanvas `SilkPigmentCanvas` (Three.js shader halus di balik potret editorial) di sisi kanan, berlanjut ke *Lookbook Index* dengan pratinjau foto mengikuti kursor (`gsap.quickTo`) ala *Sonder Tattoo* / studio editorial.
- **Emotion:** Tenang, terkurasi, intim, dan presisi dalam 3 detik pertama.
- **Motion Verb:** *"Sweep & Settle"* (meluncur tegas seperti sapuan kuas lalu mendarat presisi tanpa pantulan berlebihan).
- **Screenshot Frame:** Frame hero terbelah oleh garis vertikal 1px: judul `Switzer` besar rata kiri dengan kontras tinggi di atas beige hangat, tombol pill crimson `#9E1F2E`, dan potret editorial berlayer pigmen halus di kanan.

### Genericness Test
- *Mengapa tidak berakhir seperti template AI standar?* Tidak ada *centered hero over blob*, tidak ada kartu fitur 3 kolom simetris, tidak memakai `Fraunces`/`Instrument Serif`/`Inter`, dan palet beige-crimson dimotivasi langsung oleh permintaan klien (*Make Up by Nicha x merah-beige*) serta diverifikasi rasio kontras WCAG AA/AAA pada mode Light maupun Dark.

---

## 2. Design System Tokens (`design_system`)

### 2.1 Color Palette (Light Default + Dark Toggle)

Catatan kalibrasi: Seluruh nilai hex diisolasi di `src/app/globals.css` agar siap di-override 1:1 apabila hex persis dari file Figma disuplai di tahap berikutnya. Nilai di bawah sudah diverifikasi melewati batas kontras WCAG AA (`>= 4.5:1`).

```css
:root,
[data-theme="light"] {
  --bg-ground: #F7F2EC;          /* Warm Ivory-Beige (kanvas utama) */
  --bg-surface: #EFE7DD;         /* Soft Linen-Beige (kartu, drawer, form) */
  --bg-elevated: #FDFBF8;        /* Elevated Ivory (popover, dropdown) */
  --bg-blush-tint: #F2D6D3;      /* Dusty Blush-Pink (aksen lembut Make Up by Nicha) */
  --ink-primary: #1B1615;        /* Charcoal Espresso (16.1:1 di atas ground) */
  --ink-muted: #5E514C;          /* Warm Taupe-Umber (6.84:1 di atas ground) */
  --line-hairline: rgba(27, 22, 21, 0.14);
  --line-strong: rgba(27, 22, 21, 0.32);
  --accent-primary: #9E1F2E;     /* Crimson Berry-Red (7.02:1 di atas ground) */
  --accent-hover: #7E1623;       /* Deep Oxblood hover state */
  --on-accent: #F7F2EC;          /* Teks tombol CTA (7.02:1 di atas accent) */
  --curtain-bg: #1B1615;         /* Tirai loader & page transition */
  --status-success: #235D3A;
  --status-warning: #8A4B08;
  --status-error: #B42318;
}

[data-theme="dark"] {
  --bg-ground: #120E0E;          /* Deep Espresso-Noir */
  --bg-surface: #1D1716;         /* Elevated Charcoal */
  --bg-elevated: #261E1D;        /* Modal & active surface */
  --bg-blush-tint: #2B1D1E;      /* Deep Rose-Umber */
  --ink-primary: #F2EAE1;        /* Warm Bone-Beige (16.1:1 di atas ground) */
  --ink-muted: #B5A79E;          /* Muted Sand (8.21:1 di atas ground) */
  --line-hairline: rgba(242, 234, 225, 0.14);
  --line-strong: rgba(242, 234, 225, 0.34);
  --accent-primary: #E05A68;     /* Luminous Rose-Crimson (5.33:1 di atas ground) */
  --accent-hover: #EB7581;
  --on-accent: #120E0E;          /* Teks tombol CTA (5.33:1 di atas accent) */
  --curtain-bg: #0D0A0A;
  --status-success: #63B983;
  --status-warning: #E59F47;
  --status-error: #F06A6A;
}
```

### 2.2 Typography Scale & Families

- **Display & UI Sans (`--font-sans`):** `Switzer` (Fontshare, self-hosted via `next/font/local`, bobot `400`, `500`, `600`). Seluruh headline, subheading, navigasi, tombol, dan paragraf memakai keluarga ini. Penekanan kata dalam headline memakai **italic atau weight** dari `Switzer`, bukan mencampur serif di tengah kalimat.
- **Editorial Quote Accent (`--font-serif`):** `Newsreader` (Google `next/font/google`, *italic* `400`) khusus hanya untuk kutipan testimoni klien atau catatan kurator kecil.
- **Metadata & Tabular Figures (`--font-mono`):** `Geist Mono` (`next/font/google`) dengan `font-variant-numeric: tabular-nums` khusus untuk kode tiket (`NCHA-XXXXXX`), jam slot (`05:30 - 08:00`), durasi (`120 min`), dan nominal `IDR`.

```css
:root {
  --t-mega: clamp(3.25rem, 1.4rem + 7.5vw, 7.5rem);  /* tracking -0.04em, leading 0.92 */
  --t-xl:   clamp(2.25rem, 1.3rem + 3.6vw, 4.25rem); /* tracking -0.03em, leading 1.02 */
  --t-l:    clamp(1.5rem, 1.15rem + 1.4vw, 2.35rem); /* tracking -0.02em, leading 1.15 */
  --t-m:    clamp(1.15rem, 1.05rem + 0.45vw, 1.4rem);
  --t-body: clamp(1rem, 0.96rem + 0.15vw, 1.0625rem); /* 16-17px, leading 1.55, max-w 62ch */
  --t-ui:   0.875rem;  /* 14px untuk nav, kontrol filter, label form */
  --t-meta: 0.75rem;   /* 12px untuk kode tiket, durasi, jam slot */
}
```

### 2.3 Grid, Spacing, Shape & Iconography

- **Grid:** 12 kolom CSS Grid pada desktop (`gap: clamp(1rem, 1.8vw, 1.75rem)`, gutter luar `clamp(1.25rem, 4vw, 3.5rem)`), runtuh ke 4 kolom eksplisit pada `< 768px` (`390px` mobile design-first).
- **Shape Consistency Lock:**
  - Kontainer foto, kartu paket, input form, dan panel ledger: `border-radius: 2px` (`rounded-[2px]`) + border hairline `1px solid var(--line-hairline)` (tanpa *drop-shadow* generik).
  - Tombol CTA, filter chip, dan badge status: `border-radius: 9999px` (`rounded-full`) dengan tinggi sentuh minimal `44px` pada mobile.
- **Iconography:** Satu keluarga ikon saja yaitu `@phosphor-icons/react` (`weight="regular"` atau `strokeWidth` seragam). Dilarang menggambar SVG ikon manual atau mencampur Lucide/Heroicons, dan dilarang memakai emoji sebagai ikon UI.

---

## 3. Design Style (`design_style`)

- **Mood & Genre:** *Warm Architectural Luxury Beauty Atelier* (tenang, editorial, berkarakter, bebas kesan template SaaS atau pun kecenderungan seram).
- **Copywriting & Register (Bilingual `ID / EN`):**
  - Gunakan kalimat langsung, konkret, dan spesifik terhadap ritual makeup (mis. *"Jadwal pasti dalam hitungan menit, tanpa antre chat."* / *"Confirmed session timing in minutes, without chat back-and-forth."*).
  - **Nol em-dash (`—`) dan en-dash (`–`)** pada seluruh teks yang tampil ke pengguna; gunakan koma, titik, titik dua, atau tanda hubung `-` untuk rentang angka/jam (`05:30 - 08:00`).
  - Satu label CTA untuk satu intent di seluruh situs: `"Reservasi Jadwal"` (`ID`) / `"Book Session"` (`EN`).

---

## 4. Page Composition & Section Rhythm (Landing Page `/`)

Setiap section menggunakan keluarga tata letak berbeda (maksimal 1 kali kemunculan per pola layout di seluruh halaman) dan maksimal **1 label eyebrow per 3 section**:

```text
+-----------------------------------------------------------------------+
| CORNER NAV (<= 72px): [MAKE UP BY NICHA]  [Lookbook] [Packages]       |
|                       [Track]  [ID/EN]  [Light/Dark]  [Cart (n)]      |
+-----------------------------------+-----------------------------------+
| 1. SPLIT-FRAME HERO (min-h-100dvh)|                                   |
| Eyebrow (1/3): ATELIER & STUDIO   |  [SilkPigmentCanvas WebGL Veil]   |
| H1 (2 lines max):                 |  + Editorial Bridal/Glam Portrait |
|   Artistry framed                 |  (fallback statis penuh jika      |
|   around your hour.               |   WebGL / reduced-motion aktif)   |
| Subtext (<= 20 words)             |                                   |
| [Book Session]  (Explore Lookbook)|                                   |
+-----------------------------------+-----------------------------------+
| 2. LOOKBOOK INDEX (Obys/Sonder Index List + Floating Cursor Preview)  |
| Filter Chips: [All] [Bridal] [Soft Glam] [Graduation] [Editorial]     |
| --------------------------------------------------------------------- |
| 01  Dewy Silk Bridal        Bridal       120m   [Preview on hover]    |
| 02  Rosewood Soft Glam      Soft Glam     90m                         |
| 03  Crimson Editorial Matte Editorial    120m                         |
| 04  Luminous Morning Grad   Graduation    75m                         |
+-----------------------------------------------------------------------+
| 3. STICKY NARRATIVE: STATIC PACKAGES (Sticky Summary Left + Rows Right)|
| Sticky Left:                      | Right Scrollable Package Rows:    |
|   Paket & Durasi Terukur          | [Bridal Signature]  Rp ...  +Cart |
|   Multi-paket untuk 1 tanggal     | [Party & Bridesmaid] Rp ... +Cart |
|   acara, studio atau home service.| [Graduation Radiance] Rp .. +Cart |
|   [Buka Keranjang (n)]            | [Editorial Photoshoot] Rp.. +Cart |
+-----------------------------------------------------------------------+
| 4. HORIZONTAL FILMSTRIP: STUDIO ATMOSPHERE & RITUAL (Sonder-Inspired) |
| Eyebrow (2/3): INSIDE THE BOOKING RITUAL                              |
| [Frame 1: Hygiene & Skin Prep] -> [Frame 2: Studio / Home Kit] ->     |
| [Frame 3: Reference Photo Intake] -> [Frame 4: Exact Time Lock]       |
| (Desktop: GSAP Horizontal Pan | Mobile <768px: Native Scroll-Snap)    |
+-----------------------------------------------------------------------+
| 5. TESTIMONIALS BAND (Newsreader Italic Snippets <= 3 lines + Photo)  |
| Foto avatar nyata + kutipan singkat (nama + acara + tahun)            |
+-----------------------------------------------------------------------+
| 6. FOOTER AS FINALE (Full-Width Blush/Noir Composition)              |
| Eyebrow (3/3): READY WHEN YOUR DATE IS                                |
| Giant CTA Link: Reservasi Jadwal / Book Session                       |
| Colophon, Studio Hours, Legal & Track Ticket Link                     |
+-----------------------------------------------------------------------+
```

### Aturan Collapse Mobile (`390px`)
- Split-Frame Hero menumpuk vertikal (`auto` rows, teks dan CTA wajib terlihat di *first viewport* tanpa terpotong di bawah lipatan `100svh`).
- Lookbook Index mengganti *floating cursor preview* menjadi thumbnail inline kecil (`64x80px`, `rounded-[2px]`) di tiap baris agar tidak bergantung pada hover.
- Sticky Narrative melepas `position: sticky` menjadi alur atas-bawah berjarak nyaman (`gap-6`).
- Horizontal Filmstrip berubah menjadi `overflow-x: auto; scroll-snap-type: x mandatory` native agar gulir jari tetap 60fps.

---

## 5. Visual Effects, Motion & Three.js Contract (`visual_effects`)

### 5.1 Motion Language (*Sweep & Settle*)
- **Custom Ease Utama:** `CustomEase.create('sweep', 'M0,0 C0.22,1 0.36,1 1,1')` (`power3.out` family) untuk semua reveal teks, tirai transisi, dan panel slide.
- **Skala Durasi:**
  - Micro hover/press feedback: `180ms - 280ms` (`translate` span dalam tombol / scale `:active` `0.98`).
  - Text line & clip-path photo reveal: `750ms - 1050ms` dengan stagger `40ms - 65ms`.
  - Curtain loader awal: `<= 1600ms` (hanya pada kunjungan pertama sesi; langsung melewati jika `prefers-reduced-motion: reduce`).
- **Isolasi Library:**
  - `lenis/react` menjadi satu-satunya smooth-scroll engine, disinkronkan via `gsap.ticker`.
  - `gsap` + `@gsap/react` (`useGSAP` dengan `scope` dan `gsap.matchMedia()`) menangani scroll choreography, `SplitText` hero, `gsap.quickTo()` cursor preview, dan horizontal pan.
  - `motion/react` (`useReducedMotion`) hanya menangani state transisi komponen UI terpisah (Cart Drawer, Multi-step Checkout Form, Modal Upload Bukti Transfer). Tidak ada komponen DOM yang dikontrol oleh GSAP dan Motion bersamaan.

### 5.2 Three.js Shader Spec (`SilkPigmentCanvas`)
- **Peran:** Satu kanvas ambient beresolusi terkelola di balik panel kanan Split-Frame Hero yang merender riak kain sutera berwarna `#F7F2EC`, `#F2D6D3`, dan `#9E1F2E` (beradaptasi pada `[data-theme="dark"]` via props/uniform) yang merespons posisi pointer ter-throttle dan waktu lambat via `THREE.Timer`.
- **Guardrails Wajib:**
  - Batasi `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`.
  - Jeda `setAnimationLoop(null)` saat kanvas keluar viewport (`IntersectionObserver`) atau tab tidak aktif (`visibilitychange`).
  - Lakukan `dispose()` menyeluruh untuk `Geometry`, `Material`, `ShaderMaterial`, dan `WebGLRenderer` saat unmount.
  - Nonaktifkan kanvas sepenuhnya dan tampilkan gambar poster statis editorial apabila `prefers-reduced-motion: reduce`, `navigator.hardwareConcurrency <= 2`, atau WebGL context gagal dibuat.

---

## 6. Design Verification Checklist

1. Seluruh teks, label form, placeholder, tombol, dan status di kedua mode (`light` & `dark`) memenuhi rasio kontras WCAG AA (`>= 4.5:1`).
2. `prefers-reduced-motion: reduce` menampilkan seluruh konten secara utuh tanpa opacity `0` tertinggal, tanpa smooth scroll, dan tanpa WebGL aktif.
3. Nol em-dash (`—` / `–`) pada seluruh string UI bahasa Indonesia maupun Inggris.
4. Uji tangkapan layar produksi pada `1440px` desktop dan `390px` mobile bebas horizontal overflow dengan skor Lighthouse/axe nol pelanggaran serius/kritis.
