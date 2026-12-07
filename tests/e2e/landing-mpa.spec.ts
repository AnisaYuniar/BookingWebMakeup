import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ALL_ROUTES = [
  "/",
  "/lookbook",
  "/lookbook/dewy-silk-bridal",
  "/packages",
  "/about",
  "/book",
  "/track",
];

test.describe("Landing MPA Editorial & Functional Suite", () => {
  test("passes accessibility scans, zero runtime errors, and responsive layout across all routes", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of ALL_ROUTES) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("html")).toHaveClass(/is-loaded/, {
        timeout: 4500,
      });

      const h1 = page.locator("h1");
      await expect(h1).toHaveCount(1);
      await expect(h1).toBeVisible();

      const desktopOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(desktopOverflow, `Desktop horizontal overflow on ${route}`).toBe(
        false,
      );

      const axe = await new AxeBuilder({ page }).analyze();
      const severe = axe.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      );
      expect(severe, `Severe axe violations on ${route}`).toEqual([]);
    }

    // Separate contrast check at 390px mobile viewport on core pages
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/", "/lookbook", "/packages"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("html")).toHaveClass(/is-loaded/, {
        timeout: 4500,
      });
      const mobileOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(mobileOverflow, `Mobile horizontal overflow on ${route}`).toBe(
        false,
      );
      const axeFull = await new AxeBuilder({ page }).analyze();
      const severeFull = axeFull.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      );
      expect(severeFull, `Severe mobile axe violations on ${route}`).toEqual([]);
    }

    expect(errors).toEqual([]);
  });

  test("toggles theme and language cleanly without losing visibility or persistence", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveClass(/is-loaded/, {
      timeout: 4500,
    });

    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator("html")).toHaveAttribute("lang", "id");

    // Toggle Theme -> Dark
    await page.getByRole("button", { name: /Aktifkan mode gelap/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Toggle Language -> EN
    await page.getByRole("button", { name: /Switch language to English/i }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("h1")).toContainText("Artistry framed");
    await expect(page.locator("h1")).toBeVisible();

    // Check dark theme contrast via axe after toggle
    const darkAxe = await new AxeBuilder({ page }).analyze();
    const darkSevere = darkAxe.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(darkSevere).toEqual([]);

    // Navigate to /about and confirm persistence
    await page.goto("/about", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("adds packages to CartDrawer and persists across MPA routes to /book", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/packages", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveClass(/is-loaded/, {
      timeout: 4500,
    });

    const addButtons = page.getByRole("button", { name: /Tambah ke Keranjang/i });
    await addButtons.first().click();

    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByTestId("cart-badge")).toHaveText("1");

    await page.getByRole("button", { name: /Tambah jumlah/i }).first().click();
    await expect(page.getByTestId("cart-badge")).toHaveText("2");

    await page
      .getByRole("dialog")
      .getByRole("link", { name: /Lanjut ke Reservasi/i })
      .click();
    await page.waitForURL("**/book");
    await expect(page.locator("h1")).toContainText("Alur Reservasi");
    await expect(page.getByText(/Bridal Atelier Signature/i)).toBeVisible();
  });

  test("honors reduced motion preference and returns 404 on unknown routes", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toBeVisible();

    const response = await page.goto("/halaman-tidak-ditemukan");
    expect(response?.status()).toBe(404);
    await expect(page.locator("h1")).toBeVisible();
  });
});
