import { describe, expect, it } from "vitest";
import { formatDuration, formatIdr } from "@/lib/format";

describe("formatIdr", () => {
  it("formats Indonesian Rupiah without decimals using id-ID grouping", () => {
    const formatted = formatIdr(2500000).replace(/\u00a0/g, " ");
    expect(formatted).toBe("Rp 2.500.000");
  });

  it("formats zero cleanly", () => {
    const formatted = formatIdr(0).replace(/\u00a0/g, " ");
    expect(formatted).toBe("Rp 0");
  });

  it("throws when given negative or non-finite numbers", () => {
    expect(() => formatIdr(-100)).toThrow();
    expect(() => formatIdr(Number.NaN)).toThrow();
  });
});

describe("formatDuration", () => {
  it("formats minutes concisely in Indonesian and English", () => {
    expect(formatDuration(90, "id")).toBe("90 mnt");
    expect(formatDuration(90, "en")).toBe("90 min");
  });
});
