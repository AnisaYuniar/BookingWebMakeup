import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { faqItems } from "@/data/faq";
import { lookbookItems } from "@/data/lookbook";
import { servicePackages } from "@/data/packages";
import { heroMosaicTiles, styleShowcaseRows } from "@/data/showcase";
import { site } from "@/data/site";
import { testimonials } from "@/data/testimonials";

const BANNED_COPY =
  /\b(elevate|seamless|unleash|cutting-edge|next-gen|synergy|lorem ipsum|john doe|jane doe)\b/i;

describe("typed landing data integrity", () => {
  it("links every lookbook item to an active service package slug", () => {
    const packageIds = new Set(servicePackages.map((p) => p.id));
    expect(servicePackages.length).toBe(8);
    expect(lookbookItems.length).toBe(11);
    for (const look of lookbookItems) {
      expect(packageIds.has(look.packageId)).toBe(true);
    }

    const expectedPrices: Record<string, number> = {
      "pkg-graduation": 275000,
      "pkg-wedding-guest": 200000,
      "pkg-gradu-family": 200000,
      "pkg-prom-party": 300000,
      "pkg-sweet-seventeen": 325000,
      "pkg-engagement-prewed": 400000,
      "pkg-addon-hairdo": 150000,
      "pkg-addon-softlens": 50000,
    };
    for (const [id, price] of Object.entries(expectedPrices)) {
      expect(servicePackages.find((p) => p.id === id)?.priceIdr).toBe(price);
    }
  });

  it("ensures every declared image asset exists in public/images", () => {
    const paths = [
      site.hero.imageSrc,
      site.about.imageSrc,
      "/images/nicha.png",
      ...site.ritualFrames.map((r) => r.imageSrc),
      ...servicePackages.map((p) => p.imageUrl),
      ...lookbookItems.map((l) => l.imageUrl),
      ...testimonials.map((t) => t.avatarSrc),
      ...heroMosaicTiles.map((t) => t.imageSrc),
      ...styleShowcaseRows.flatMap((r) => [
        r.leftImage.src,
        r.rightImage.src,
        ...r.avatars,
      ]),
    ];

    for (const rel of paths) {
      const abs = path.join(process.cwd(), "public", rel.replace(/^\/+/, ""));
      expect(fs.existsSync(abs), `Missing image asset: ${rel}`).toBe(true);
    }
  });

  it("contains no em/en dashes or banned AI filler copy", () => {
    const serialized = JSON.stringify({
      site,
      servicePackages,
      lookbookItems,
      heroMosaicTiles,
      styleShowcaseRows,
      testimonials,
      faqItems,
    });
    expect(faqItems.length).toBe(7);
    expect(serialized).not.toMatch(/[\u2013\u2014]/);
    expect(serialized).not.toMatch(BANNED_COPY);
  });
});
