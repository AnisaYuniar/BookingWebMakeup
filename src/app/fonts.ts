import localFont from "next/font/local";

export const switzer = localFont({
  src: [
    { path: "../fonts/switzer-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/switzer-400-italic.woff2", weight: "400", style: "italic" },
    { path: "../fonts/switzer-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/switzer-500-italic.woff2", weight: "500", style: "italic" },
    { path: "../fonts/switzer-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../fonts/switzer-600-italic.woff2", weight: "600", style: "italic" },
  ],
  variable: "--font-switzer",
  display: "swap",
});

export const newsreader = localFont({
  src: [
    { path: "../fonts/newsreader-400-italic.woff2", weight: "400", style: "italic" },
    { path: "../fonts/newsreader-400-normal.woff2", weight: "400", style: "normal" },
  ],
  variable: "--font-newsreader",
  display: "swap",
});

export const geistMono = localFont({
  src: [
    { path: "../fonts/geist-mono-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/geist-mono-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-geist-mono",
  display: "swap",
});
