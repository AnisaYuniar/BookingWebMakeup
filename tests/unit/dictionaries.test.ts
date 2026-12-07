import { describe, expect, it } from "vitest";
import { dictionaries, getDictionary } from "@/lib/i18n/dictionaries";

function collectStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(collectStrings);
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(collectStrings);
  }
  return [];
}

function collectKeys(value: unknown, prefix = ""): string[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([k, v]) =>
    collectKeys(v, prefix ? `${prefix}.${k}` : k)
  );
}

describe("bilingual dictionaries", () => {
  it("keeps identical key paths across Indonesian and English", () => {
    expect(collectKeys(dictionaries.id)).toEqual(collectKeys(dictionaries.en));
  });

  it("contains zero em-dashes or en-dashes in any visible UI copy", () => {
    const allStrings = [
      ...collectStrings(dictionaries.id),
      ...collectStrings(dictionaries.en),
    ];
    for (const str of allStrings) {
      expect(str).not.toMatch(/[\u2013\u2014]/);
    }
  });

  it("defaults safely to Indonesian for unknown locale codes", () => {
    expect(getDictionary("en").cta.bookSession).toBe("Book Session");
    expect(getDictionary("id").cta.bookSession).toBe("Reservasi Jadwal");
    expect(getDictionary("fr" as never).cta.bookSession).toBe("Reservasi Jadwal");
  });
});
