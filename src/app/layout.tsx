import type { Metadata } from "next";
import { switzer, newsreader, geistMono } from "./fonts";
import "./globals.css";
import { ThemeProvider } from "@/lib/theme/ThemeProvider";
import { LocaleProvider } from "@/lib/i18n/context";
import { CartProvider } from "@/lib/cart/cart-store";
import { CornerNav } from "@/components/layout/CornerNav";
import { CornerUtilityPill } from "@/components/layout/CornerUtilityPill";
import { CartDrawerHost } from "@/components/cart/CartDrawerHost";
import { FooterFinale } from "@/components/layout/FooterFinale";
import { Motion } from "@/components/Motion";
import { site } from "@/data/site";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | Atelier Tata Rias & Reservasi Jadwal`,
    template: `%s | ${site.name}`,
  },
  description:
    "Atelier makeup artist profesional di Jakarta dengan harga paket tetap, estimasi durasi transparan, lookbook editorial, dan sistem kunci jadwal satu sesi.",
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${site.name} | Atelier Tata Rias & Reservasi Jadwal`,
    description:
      "Riasan pengantin, wisuda, dan editorial terkurasi dengan kunci jam eksklusif satu sesi bersama Nicha.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} | Atelier Tata Rias`,
    description: "Lookbook editorial, paket harga tetap, dan reservasi slot makeup terukur.",
  },
};

const PRE_PAINT_SCRIPT = `
(function() {
  var doc = document.documentElement;
  doc.classList.add('js');
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    doc.classList.add('motion');
  }
  try {
    var t = localStorage.getItem('nicha-theme');
    doc.dataset.theme = t === 'dark' ? 'dark' : 'light';
    var l = localStorage.getItem('nicha-locale');
    if (l === 'en' || l === 'id') doc.lang = l;
  } catch (e) {}
})();
`;

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "BeautySalon",
  name: site.name,
  url: site.url,
  email: site.email,
  sameAs: [site.instagram],
  address: {
    "@type": "PostalAddress",
    addressLocality: "Jakarta Selatan",
    addressCountry: "ID",
  },
  priceRange: "$$",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="id"
      data-theme="light"
      className={`${switzer.variable} ${newsreader.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PRE_PAINT_SCRIPT }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Lewati ke konten
        </a>

        <div id="curtain" aria-hidden="true">
          <div className="curtain__panel" />
        </div>

        <div id="cursor" aria-hidden="true">
          <span data-cursor-label />
        </div>

        <div id="loader" role="status" aria-label="Memuat atelier">
          <div className="flex items-end justify-between overflow-hidden">
            <span
              className="font-serif text-2xl italic tracking-[-0.01em]"
              data-loader-out
            >
              {site.name}
            </span>
            <span
              className="font-mono text-sm tabular-nums tracking-[0.06em]"
              data-loader-out
              data-loader-count
            >
              000
            </span>
          </div>
          <div
            className="mt-4 h-px w-full origin-left scale-x-0 bg-current"
            data-loader-bar
          />
        </div>

        <ThemeProvider>
          <LocaleProvider>
            <CartProvider>
              <CornerNav />
              <CornerUtilityPill />
              <CartDrawerHost />
              <main id="main" tabIndex={-1} className="pt-[68px]">
                {children}
              </main>
              <FooterFinale />
            </CartProvider>
          </LocaleProvider>
        </ThemeProvider>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <Motion />
      </body>
    </html>
  );
}
