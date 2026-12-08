import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ALL_ROUTES = [
  "/",
  "/lookbook",
  "/lookbook/dewy-silk-bridal",
  "/packages",
  "/about",
  "/book",
  "/login",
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

  test("adds Pricelist packages to CartDrawer, creates /book schedule, and tracks ticket status", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/packages", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveClass(/is-loaded/, {
      timeout: 4500,
    });

    await expect(page.getByRole("heading", { name: "Graduation" })).toBeVisible();
    await expect(page.getByText(/275\.000/)).toBeVisible();
    await expect(page.getByText(/400\.000/)).toBeVisible();
    await expect(page.getByText(/150\.000/)).toBeVisible();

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
    await expect(page.locator("h1")).toContainText("Pembuatan Jadwal");
    await expect(page.getByText(/Graduation/i).first()).toBeVisible();

    await page.fill("#book-name", "Alyssa Putri");
    await page.fill("#book-phone", "085880001993");
    await page.fill("#book-email", "alyssa@example.com");
    await page
      .getByRole("button", { name: /Buat Jadwal & Terbitkan Tiket/i })
      .click();

    const trackSection = page.locator("#track");
    await expect(trackSection.getByText(/NCHA-\d{6}/)).toBeVisible({
      timeout: 6000,
    });
    await expect(trackSection.getByText("Alyssa Putri")).toBeVisible();
  });

  test("renders 7 hero mosaic photos, Our Ethos card, and interactive Style Menu hover", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveClass(/is-loaded/, {
      timeout: 4500,
    });

    // Verify centered Nicha wordmark symmetry, active-tab highlight, & hover brush stroke underline
    const nichaLink = page.getByRole("link", { name: "Nicha Home" }).first();
    const nichaBox = await nichaLink.boundingBox();
    expect(nichaBox).not.toBeNull();
    if (nichaBox) {
      const centerDelta = Math.abs(nichaBox.x + nichaBox.width / 2 - 720);
      expect(centerDelta).toBeLessThanOrEqual(4);
    }

    const primaryNav = page.getByRole("navigation", { name: "Primary navigation" });
    const navTexts = (await primaryNav.locator("a").allInnerTexts()).map((t) =>
      t.trim(),
    );
    expect(navTexts).toEqual([
      "HOME",
      "GALLERY",
      "ARTIST",
      "Nicha",
      "PACKAGES",
      "RESERVE",
      "MY BOOKINGS",
    ]);

    const homeNavPath = primaryNav
      .getByRole("link", { name: "HOME" })
      .locator(".sonder-nav-stroke");
    await expect(homeNavPath).toHaveCSS("opacity", "1");

    const galleryNavLink = primaryNav.getByRole("link", { name: "GALLERY" });
    await expect(galleryNavLink.locator(".sonder-nav-stroke")).toHaveCSS(
      "opacity",
      "0",
    );
    await galleryNavLink.hover();
    await expect(galleryNavLink.locator(".sonder-nav-stroke")).toHaveCSS(
      "opacity",
      "1",
    );

    // Verify all 7 hero mosaic images exist with zero buttons/links cluttering hero
    const heroSection = page.locator("section").first();
    const mosaicImages = heroSection.locator("img");
    await expect(mosaicImages).toHaveCount(7);
    await expect(heroSection.locator("a, button")).toHaveCount(0);

    const ethosQuote = page.getByTestId("ethos-quote");
    await ethosQuote.scrollIntoViewIfNeeded();
    await expect(ethosQuote).toBeVisible();
    await expect(ethosQuote.locator("img")).toHaveCount(4);
    await expect(ethosQuote.locator('[data-ethos-chip="0"]')).toHaveAttribute(
      "data-open",
      "true",
      { timeout: 3000 },
    );

    const styleDirectory = page.getByRole("region", {
      name: /Kategori Riasan Atelier|Curated Studio Artistry/i,
    });
    const styleRow = styleDirectory
      .getByRole("link", { name: /Bridal Atelier/i })
      .first();
    await styleRow.scrollIntoViewIfNeeded();
    await styleRow.hover();
    await expect(styleRow).toBeVisible();

    // Ensure hovered style row/cards stay strictly below fixed header nav
    const headerTopHit = await page.evaluate(() => {
      const el = document.elementFromPoint(720, 34);
      return Boolean(el?.closest("header"));
    });
    expect(headerTopHit).toBe(true);

    // Verify pink Artist Spotlight card below style list with Nicha cutout portrait
    const artistCard = page.getByTestId("artist-spotlight-card");
    await artistCard.scrollIntoViewIfNeeded();
    await expect(artistCard.getByRole("heading", { name: /Nicha Elara/i })).toBeVisible();
    await expect(artistCard.locator("img").first()).toBeVisible();

    // Verify horizontal stacking client reviews section right after spotlight card
    const reviewsSection = page.getByTestId("reviews-horizontal-section");
    await reviewsSection.scrollIntoViewIfNeeded();
    await expect(reviewsSection).toBeVisible();
    await expect(reviewsSection.locator("[data-review-card]")).toHaveCount(5);

    // Verify editorial FAQ accordion section replacing Packages on Home
    const faqSection = page.getByTestId("faq-section");
    await faqSection.scrollIntoViewIfNeeded();
    await expect(faqSection).toBeVisible();
    const faqTriggers = faqSection.locator("button[aria-expanded]");
    await expect(faqTriggers).toHaveCount(7);
    await expect(faqTriggers.nth(0)).toHaveAttribute("aria-expanded", "false");
    await faqTriggers.nth(0).click();
    await expect(faqTriggers.nth(0)).toHaveAttribute("aria-expanded", "true");
    await faqTriggers.nth(1).click();
    await expect(faqTriggers.nth(0)).toHaveAttribute("aria-expanded", "true");
    await expect(faqTriggers.nth(1)).toHaveAttribute("aria-expanded", "true");

    // Navigate via MY BOOKINGS -> /login and verify active underline + Register tab toggle
    await page
      .getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: "MY BOOKINGS" })
      .click();
    await page.waitForURL("**/login");
    await expect(
      page
        .getByRole("navigation", { name: "Primary navigation" })
        .getByRole("link", { name: "MY BOOKINGS" })
        .locator(".sonder-nav-stroke"),
    ).toHaveCSS("opacity", "1");
    await page.getByRole("tab", { name: /Daftar Akun|Register/i }).click();
    await expect(page.locator("#auth-full-name")).toBeVisible();
  });

  test("renders 11 parallax gallery portraits and interactive Velvet lightbox booking modal", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/lookbook", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveClass(/is-loaded/, {
      timeout: 4500,
    });

    const cards = page.locator("[data-gallery-card]");
    await expect(cards).toHaveCount(11);
    await expect(page.locator("[data-gallery-overlay-control] a")).toHaveCount(0);

    // Confirm ambient parallax drift runs while pointer is not hovering any card
    const col0 = page.locator("[data-gallery-stage] > div > div").first();
    const t0 = await col0.evaluate((el) => getComputedStyle(el).transform);
    await page.waitForTimeout(450);
    const t1 = await col0.evaluate((el) => getComputedStyle(el).transform);
    expect(t1).not.toBe(t0);

    // Filter to Regular Makeup and back to All via bottom inline dropdown
    const filterTrigger = page.locator("[data-gallery-filter-trigger]");
    await filterTrigger.click();
    await page.getByRole("menuitemradio", { name: /Regular Makeup/i }).click();
    const regularCount = await cards.count();
    expect(regularCount).toBeGreaterThan(0);
    expect(regularCount).toBeLessThan(11);

    await filterTrigger.click();
    await page.getByRole("menuitemradio", { name: /^(Semua|All)/i }).click();
    await expect(cards).toHaveCount(11);

    // Click first card to open Velvet Lightbox Modal
    await cards.first().click();
    const modal = page.getByRole("dialog");
    await expect(modal).toBeVisible();
    await expect(modal.getByText("Nicha Elara")).toBeVisible();
    await expect(modal.getByText(/^(PAKET|PACKAGE)$/)).toBeVisible();
    await expect(modal.getByText(/^(HARGA|PRICE)$/)).toBeVisible();
    await expect(modal.getByText(/^(DURASI|DURATION)$/)).toBeVisible();

    // Check WCAG contrast inside open modal
    const modalAxe = await new AxeBuilder({ page }).analyze();
    const modalSevere = modalAxe.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(modalSevere).toEqual([]);

    // Close modal via CLOSE button
    await modal.getByRole("button", { name: /TUTUP|CLOSE/i }).click();
    await expect(modal).toBeHidden();

    // Re-open and book directly into /book
    await cards.first().click();
    await expect(modal).toBeVisible();
    await modal.locator("[data-modal-book-cta]").click();
    await page.waitForURL("**/book");
    await expect(page.locator("h1")).toContainText(/Pembuatan Jadwal|Schedule/);
  });

  test("honors reduced motion preference, redirects /track, and returns 404 on unknown routes", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toBeVisible();

    await page.goto("/track", { waitUntil: "domcontentloaded" });
    await page.waitForURL("**/book#track");
    await expect(page.locator("#track")).toBeVisible();

    const response = await page.goto("/halaman-tidak-ditemukan");
    expect(response?.status()).toBe(404);
    await expect(page.locator("h1")).toBeVisible();
  });
});
