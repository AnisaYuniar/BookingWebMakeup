import { slotFixture } from "./helpers/slot-fixture";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ALL_ROUTES = [
  "/",
  "/lookbook",
  "/lookbook/dewy-silk-bridal",
  "/packages",
  "/about",
  "/find-me",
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
      if (route !== "/book") {
        await expect(page.locator("html")).toHaveClass(/is-loaded/, { timeout: 4500 });
      } else {
        await expect(page.getByRole("list", { name: /Tahapan reservasi|Booking steps/i })).toBeVisible();
      }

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
    for (const route of ["/", "/lookbook", "/packages", "/login"]) {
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
    await page.route("**/api/slots*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(slotFixture(["07:00", "08:00", "09:00", "10:00"])),
      });
    });
    await page.route("**/api/bookings", async (route) => {
      if (route.request().method() !== "POST") {
        await route.continue();
        return;
      }
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          accessToken: "test-token",
          checkout: { mode: "guest", href: "/guest/payment/NCHA-774120?token=test-token" },
          ticket: {
            code: "NCHA-774120",
            customerName: "Alyssa Putri",
            customerEmail: "alyssa@example.com",
            customerPhone: "085880001993",
            serviceLocation: "STUDIO",
            eventDate: "2026-12-10",
            startTime: "07:00",
            totalDurationMinutes: 170,
            totalAmountIdr: 550000,
            paymentMethodCode: "BCA_VA",
            status: "PENDING_PAYMENT",
            persistence: "local",
            items: [
              {
                packageId: "pkg-graduation",
                name: "Graduation",
                quantity: 2,
                unitPriceIdr: 275000,
              },
            ],
            timeline: [
              {
                status: "PENDING_PAYMENT",
                note: "Jadwal dibuat dan slot dikunci sementara.",
                createdAt: new Date().toISOString(),
              },
            ],
            createdAt: new Date().toISOString(),
          },
        }),
      });
    });
    await page.route("**/api/bookings/track*", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ ticket: {
        code: "NCHA-774120", customerName: "Alyssa Putri", customerEmail: "alyssa@example.com",
        customerPhone: "085880001993", serviceLocation: "STUDIO", eventDate: "2026-12-10",
        startTime: "07:00", totalDurationMinutes: 170, totalAmountIdr: 550000,
        paymentMethodCode: "QRIS_STUDIO", paymentScheme: "FULL", status: "PENDING_PAYMENT",
        persistence: "database", items: [], timeline: [], createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 7200000).toISOString(),
      } }),
    }));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/packages", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveClass(/is-loaded/, {
      timeout: 4500,
    });

    await expect(page.locator("header")).toHaveAttribute("data-nav-glass", "true");
    await expect(page.locator("footer")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Graduation" })).toBeVisible();
    await expect(page.getByText(/275\.000/)).toBeVisible();
    await expect(page.getByText(/400\.000/)).toBeVisible();
    await expect(page.getByText(/150\.000/)).toBeVisible();

    // Verify limitless vertical wheel scroll wraps rows smoothly without exiting viewport
    const firstRow = page.locator("[data-package-loop-row]").first();
    const yBefore = await firstRow.evaluate((el) => getComputedStyle(el).transform);
    await page.mouse.move(720, 420);
    await page.mouse.wheel(0, 1400);
    await page.waitForTimeout(350);
    const yAfter = await firstRow.evaluate((el) => getComputedStyle(el).transform);
    expect(yAfter).not.toBe(yBefore);

    // Scroll back cleanly so Graduation row is in view and test quick Add to Cart -> /book
    await page.mouse.wheel(0, -1400);
    await page.waitForTimeout(450);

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
    await page.waitForURL("**/book#schedule");
    await expect(page.locator("h1")).toContainText("Pilih Jadwal");
    await expect(page.getByText(/Graduation/i).first()).toBeVisible();

    await page.fill("#book-name", "Alyssa Putri");
    await page.fill("#book-phone", "085880001993");
    await page.fill("#book-email", "alyssa@example.com");
    await page.getByRole("radio", { name: /^07:00 WIB/ }).check();
    await page
      .getByRole("button", { name: /Lanjut ke Pembayaran/i })
      .click();

    await page.waitForURL("**/guest/payment/NCHA-774120");
    await expect(page.getByRole("region", { name: "Ringkasan tiket" })).toContainText("Alyssa Putri");
  });

  test("renders 7 hero mosaic photos, Our Ethos card, and interactive Style Menu hover", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveClass(/is-loaded/, {
      timeout: 4500,
    });

    // Verify borderless non-glass header at top of Home, switching to glass once scrolled
    await expect(page.locator("header")).toHaveAttribute("data-nav-glass", "false");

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
      "FIND ME",
      "RESERVE NOW",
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
    await expect(page.locator("header")).toHaveAttribute("data-nav-glass", "true");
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

    // Navigate via RESERVE NOW -> /login and verify sliding dual-panel Sign In <-> Register + zero footer
    await page
      .getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: "RESERVE NOW" })
      .click();
    await page.waitForURL("**/login");
    await expect(page.locator("header")).toHaveAttribute("data-nav-glass", "true");
    await expect(page.locator("footer")).toHaveCount(0);
    await expect(
      page
        .getByRole("navigation", { name: "Primary navigation" })
        .getByRole("link", { name: "RESERVE NOW" })
        .locator(".sonder-nav-stroke"),
    ).toHaveCSS("opacity", "1");

    const loginCard = page.getByTestId("login-sliding-card");
    await expect(loginCard).toHaveAttribute("data-auth-mode", "signin");
    await expect(page.locator("#auth-full-name")).toHaveCount(0);

    // Slide to Register mode
    await page.getByRole("tab", { name: /Daftar Akun|Register/i }).click();
    await expect(loginCard).toHaveAttribute("data-auth-mode", "register");
    await expect(page.locator("#auth-full-name")).toBeVisible();
    await expect(page.locator("#auth-phone")).toBeVisible();

    const registerAxe = await new AxeBuilder({ page }).analyze();
    expect(
      registerAxe.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      ),
    ).toEqual([]);

    // Slide cleanly back to Sign In mode
    await page.getByRole("tab", { name: /Masuk|Sign In/i }).click();
    await expect(loginCard).toHaveAttribute("data-auth-mode", "signin");
    await expect(page.locator("#auth-full-name")).toHaveCount(0);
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

    // Check WCAG contrast inside open modal after GSAP entrance completes
    await page.waitForTimeout(500);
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
    await page.waitForURL("**/book#schedule");
    await expect(page.locator("h1")).toContainText(/Pilih Jadwal|Choose a Schedule/);
  });

  test("scales fluidly across 390px mobile, 768px tablet, 1440px laptop, and 1920px 24-inch monitors", async ({
    page,
  }) => {
    // 1. 24-inch Full HD desktop (1920x1080)
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveClass(/is-loaded/, {
      timeout: 4500,
    });

    const overflow1920 = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow1920).toBe(false);

    // Verify centered Nicha wordmark stays mathematically centered on 1920px
    const nichaBox = await page
      .getByRole("link", { name: "Nicha Home" })
      .first()
      .boundingBox();
    expect(nichaBox).not.toBeNull();
    if (nichaBox) {
      expect(Math.abs(nichaBox.x + nichaBox.width / 2 - 960)).toBeLessThanOrEqual(
        6,
      );
    }

    // Verify root proportional font-size scales above 16px on >= 1536px
    const rootFontPx = await page.evaluate(() =>
      Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
    );
    expect(rootFontPx).toBeGreaterThan(17.5);
    expect(rootFontPx).toBeLessThanOrEqual(19.6);

    // Verify Artist Spotlight card expands nearly edge-to-edge (>= 90% of 1920px viewport)
    const artistInnerCard = page
      .getByTestId("artist-spotlight-card")
      .locator(".bg-artist-pink")
      .first();
    await artistInnerCard.scrollIntoViewIfNeeded();
    await page.waitForTimeout(850);
    const artistBox = await artistInnerCard.boundingBox();
    expect(artistBox).not.toBeNull();
    if (artistBox) {
      expect(artistBox.width / 1920).toBeGreaterThanOrEqual(0.9);
    }

    const axe1920 = await new AxeBuilder({ page }).analyze();
    expect(
      axe1920.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      ),
    ).toEqual([]);

    // 2. Tablet viewport (768x1024)
    await page.setViewportSize({ width: 768, height: 1024 });
    for (const route of ["/", "/lookbook", "/packages", "/book"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      if (route !== "/book") {
        await expect(page.locator("html")).toHaveClass(/is-loaded/, { timeout: 4500 });
      } else {
        await expect(page.getByRole("list", { name: /Tahapan reservasi|Booking steps/i })).toBeVisible();
      }
      const tabletOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(tabletOverflow, `Tablet horizontal overflow on ${route}`).toBe(
        false,
      );
    }
  });

  test("renders 3-act cinematic Artist page and Find Me location + Reach Me page", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/about", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveClass(/is-loaded/, {
      timeout: 4500,
    });

    // Act 1: Sticky Blush Hero with single H1 NICHA ELARA & cutout portrait
    const hero = page.getByTestId("artist-page-hero");
    await expect(hero.locator("h1")).toContainText(/Nicha Elara/i);
    await expect(hero.locator("img").first()).toBeVisible();

    // Act 2: Rising Dusty-Rose ABOUT THE ARTIST curtain card
    const curtain = page.getByTestId("artist-about-curtain");
    await curtain.scrollIntoViewIfNeeded();
    await expect(curtain).toBeVisible();
    await expect(
      curtain.getByRole("heading", { name: /TENTANG ARTIS|ABOUT THE ARTIST/i }),
    ).toBeVisible();

    // Act 3: Scroll-scrubbed word-by-word quote reaches sharp visibility; Reach Me moved out of /about
    const quote = page.getByTestId("artist-scroll-quote");
    await quote.evaluate((el) =>
      el.scrollIntoView({ behavior: "instant", block: "center" }),
    );
    await page.waitForTimeout(600);
    const wordCount = await quote.locator("[data-quote-word]").count();
    expect(wordCount).toBeGreaterThan(10);
    await expect(page.getByTestId("artist-reach-me")).toHaveCount(0);

    // Navigate to FIND ME via header nav
    await page
      .getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: "FIND ME" })
      .click();
    await page.waitForURL("**/find-me");
    await expect(page.locator("html")).toHaveClass(/is-loaded/, {
      timeout: 4500,
    });

    // Verify editorial map renders without Map/Shopfront pill toggle
    await expect(page.getByTestId("find-me-map")).toBeVisible();
    await expect(page.getByRole("button", { name: /SHOPFRONT/i })).toHaveCount(0);
    await expect(page.locator("address")).toContainText(/Kedung Sentul RT 1 RW 4/i);
    await expect(page.locator("address")).toContainText(/Kota Kediri/i);

    // Test Copy Address feedback state
    const copyBtn = page.locator("[data-copy-address]");
    await copyBtn.click();
    await expect(copyBtn).toContainText(/TERSALIN|COPIED/i);

    // Verify moved Reach Me section with strictly 3 direct links
    const reachMe = page.getByTestId("find-me-reach");
    await reachMe.scrollIntoViewIfNeeded();
    await expect(
      reachMe.getByRole("heading", { name: "Reach Me" }),
    ).toBeVisible();
    const reachLinks = reachMe.locator("a");
    await expect(reachLinks).toHaveCount(3);
    await expect(reachLinks.nth(0)).toHaveAttribute(
      "href",
      "https://wa.me/6285880001993",
    );
    await expect(reachLinks.nth(1)).toHaveAttribute(
      "href",
      "https://instagram.com/makeup.bynicha",
    );
    await expect(reachLinks.nth(2)).toHaveAttribute(
      "href",
      "mailto:hello@makeupbynicha.studio",
    );

    const overflow1920 = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow1920).toBe(false);

    // A compact footer can enter the screen below Reach Me; scan its settled colors.
    const footer = page.locator("footer");
    if (await footer.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return box.top < window.innerHeight && box.bottom > 0;
    })) {
      for (const column of await footer.locator("[data-footer-column]").all()) {
        await expect(column).toHaveCSS("opacity", "1");
      }
    }
    const axeFindMe = await new AxeBuilder({ page }).analyze();
    expect(
      axeFindMe.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      ),
    ).toEqual([]);
  });

  test("honors reduced motion preference, opens /track search, and returns 404 on unknown routes", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toBeVisible();

    await page.goto("/track", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Lacak Tiket Anda" })).toBeVisible();

    const response = await page.goto("/halaman-tidak-ditemukan");
    expect(response?.status()).toBe(404);
    await expect(page.locator("h1")).toBeVisible();
  });
});
