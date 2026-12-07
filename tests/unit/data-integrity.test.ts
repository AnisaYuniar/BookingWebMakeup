import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { lookbookItems } from "@/data/lookbook";
import { servicePackages } from "@/data/packages";
import { site } from "@/data/site";
import { testimonials } from "@/data/testimonials";

const BANNED_COPY =
  /\b(elevate|seamless|unleash|cutting-edge|next-gen|synergy|lorem ipsum|john doe|jane doe)\b/i;

describe("typed landing data integrity", () => {
  it("links every lookbook item to an active service package slug", () => {
    const packageIds = new Set(servicePackages.map((p) => p.id));
    expect(servicePackages.length).toBeGreaterThanOrEqual(4);
    expect(lookbookItems.length).toBeGreaterThanOrEqual(4);
    for (const look of lookbookItems) {
      expect(packageIds.has(look.packageId)).toBe(true);
    }
  });

  it("ensures every declared image asset exists in public/images", () => {
    const paths = [
      site.hero.imageSrc,
      site.about.imageSrc,
      ...site.ritualFrames.map((r) => r.imageSrc),
      ...servicePackages.map((p) => p.imageUrl),
      ...lookbookItems.map((l) => l.imageUrl),
      ...testimonials.map((t) => t.avatarSrc),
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
      testimonials,
    });
    expect(serialized).not.toMatch(/[\u2013\u2014]/);
    expect(serialized).not.toMatch(BANNED_COPY);
  });
});
