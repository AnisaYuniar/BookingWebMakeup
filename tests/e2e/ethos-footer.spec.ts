import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function openHome(page: Page) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("page-transition")).toHaveAttribute("data-phase", "idle", { timeout: 12_000 });
  await expect(page.locator("html")).toHaveClass(/is-loaded/);
}

async function center(page: Page, testId: string) {
  if (testId === "footer-wordmark") {
    // Scroll to the footer's flow slot, not its temporarily fixed visual layer.
    await page.getByTestId("footer-reveal-slot").evaluate((slot) => {
      const wordmark = slot.querySelector<HTMLElement>('[data-testid="footer-wordmark"]')!;
      const top = window.scrollY + slot.getBoundingClientRect().top + wordmark.offsetTop + wordmark.offsetHeight / 2 - window.innerHeight / 2;
      window.scrollTo({ top, behavior: "instant" });
    });
    return;
  }
  await page.getByTestId(testId).evaluate((el) =>
    el.scrollIntoView({ behavior: "instant", block: "center" }),
  );
}

async function captureFooter(page: Page, path: string) {
  // Fit the whole footer so the screenshot's own scrolling cannot reset its reveal.
  const viewport = page.viewportSize()!;
  const height = await page.locator("footer").evaluate((el) => Math.ceil(el.getBoundingClientRect().height));
  await page.setViewportSize({ width: viewport.width, height: height + 100 });
  await center(page, "footer-wordmark");
  await expect(page.getByTestId("footer-wordmark")).toHaveAttribute("data-wordmark-state", "revealed");
  await page.locator("footer").screenshot({ path, style: "header, .skip-link { visibility: hidden !important; }" });
  await page.setViewportSize(viewport);
}

test("reveals ethos lines before breathing, pauses offscreen, and keeps words readable", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHome(page);
  const ethos = page.getByTestId("ethos-quote");
  await expect(ethos.locator("[data-ethos-line]")).toHaveCount(4);
  await center(page, "ethos-quote");
  await expect(ethos.locator('[data-ethos-chip][data-open="true"]')).toHaveCount(4);
  await expect(ethos).toHaveAttribute("data-ethos-state", "revealed");
  await expect.poll(() => ethos.locator('[data-ethos-chip][data-open="false"]').count()).toBeGreaterThan(0);
  const text = await ethos.locator("h2").innerText();
  await expect(ethos.locator("h2")).toContainText("Setiap riasan");

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(ethos).toHaveAttribute("data-ethos-playing", "false");
  const mask = await ethos.locator("[data-ethos-chip]").evaluateAll((chips) => chips.map((chip) => chip.getAttribute("data-open")));
  await page.waitForTimeout(1800);
  expect(await ethos.locator("[data-ethos-chip]").evaluateAll((chips) => chips.map((chip) => chip.getAttribute("data-open")))).toEqual(mask);
  await center(page, "ethos-quote");
  await expect(ethos).toHaveAttribute("data-ethos-playing", "true");
  expect(await ethos.locator("h2").innerText()).toBe(text);

  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(ethos).toHaveAttribute("data-ethos-playing", "false");
  const pausedWidths = await ethos.locator("[data-ethos-chip]").evaluateAll((chips) => chips.map((chip) => chip.getBoundingClientRect().width));
  await page.waitForTimeout(1200);
  expect(await ethos.locator("[data-ethos-chip]").evaluateAll((chips) => chips.map((chip) => chip.getBoundingClientRect().width))).toEqual(pausedWidths);
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(ethos).toHaveAttribute("data-ethos-playing", "true");
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await center(page, "ethos-quote");
    await expect(ethos).toHaveAttribute("data-ethos-state", "revealed");
    expect(await ethos.locator("[data-ethos-line]").evaluateAll((lines) => lines.every((line) => {
      const mask = line.parentElement!.getBoundingClientRect();
      return Array.from(line.children).every((child) => Array.from(child.getClientRects()).every((r) =>
        r.left >= mask.left - 1 && r.right <= mask.right + 1 && r.top >= mask.top - 1 && r.bottom <= mask.bottom + 1,
      ));
    }))).toBe(true);
  }
});

test("replays the botanical wordmark after leaving the viewport and preserves footer navigation", async ({ page }) => {
  await openHome(page);
  const wordmark = page.getByTestId("footer-wordmark");
  const footer = page.locator("footer");
  await center(page, "footer-wordmark");
  await expect(wordmark).toHaveAttribute("data-wordmark-state", "revealed");
  await expect(wordmark.getByRole("img", { name: "Nicha" })).toHaveCount(1);
  await expect(wordmark.locator("[data-wordmark-letter]")).toHaveCount(5);
  const inkBounds = await wordmark.locator("text").evaluateAll(async (letters) => {
    await document.fonts.ready;
    const context = document.createElement("canvas").getContext("2d")!;
    return letters.map((letter) => {
      const font = getComputedStyle(letter);
      context.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
      const ink = context.measureText(letter.textContent!);
      const scale = Number(letter.getAttribute("textLength")) / ink.width;
      const x = Number(letter.getAttribute("x"));
      const y = Number(letter.getAttribute("y"));
      return {
        letter: letter.textContent,
        left: x - ink.actualBoundingBoxLeft * scale,
        right: x + ink.actualBoundingBoxRight * scale,
        top: y - ink.actualBoundingBoxAscent,
        bottom: y + ink.actualBoundingBoxDescent,
      };
    });
  });
  for (const ink of inkBounds) {
    expect(ink.left, `${ink.letter} left serif`).toBeGreaterThanOrEqual(0);
    expect(ink.right, `${ink.letter} right serif`).toBeLessThanOrEqual(1100);
    expect(ink.top, `${ink.letter} top`).toBeGreaterThanOrEqual(0);
    expect(ink.bottom, `${ink.letter} bottom`).toBeLessThanOrEqual(250);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(wordmark).toHaveAttribute("data-wordmark-state", "ready");
  await center(page, "footer-wordmark");
  await expect(wordmark).toHaveAttribute("data-wordmark-state", "revealed");

  const track = footer.getByRole("link", { name: "Lacak Tiket", exact: true });
  await expect(track).toHaveAttribute("href", "/track");
  await expect(footer.getByRole("link", { name: "Reservasi Jadwal", exact: true })).toHaveAttribute("href", "/book");
  await track.click();
  await expect(page).toHaveURL(/\/track$/);
  await expect(page.getByRole("heading", { name: "Lacak Tiket Anda" })).toBeVisible();
  await openHome(page);
  await center(page, "footer-wordmark");
  await page.locator("footer").getByRole("link", { name: "Reservasi Jadwal", exact: true }).click();
  await expect(page).toHaveURL(/\/book$/);
});

test("supports live reduced motion and restores all four inline photos", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openHome(page);
  const ethos = page.getByTestId("ethos-quote");
  const wordmark = page.getByTestId("footer-wordmark");
  await center(page, "ethos-quote");
  await expect(ethos.locator('[data-ethos-chip][data-open="true"]')).toHaveCount(4);
  for (const chip of await ethos.locator("[data-ethos-chip]").all()) {
    await expect(chip).toBeVisible();
  }
  await center(page, "footer-wordmark");
  await expect(wordmark).toHaveAttribute("data-wordmark-state", "static");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(wordmark).toHaveAttribute("data-wordmark-state", "revealed");
  await center(page, "ethos-quote");
  await expect.poll(() => ethos.locator('[data-ethos-chip][data-open="false"]').count()).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(ethos.locator('[data-ethos-chip][data-open="true"]')).toHaveCount(4);
  await expect(ethos).toHaveAttribute("data-ethos-playing", "false");
});

for (const width of [1440, 390]) {
  test(`keeps footer accessible and responsive in ID/EN and light/dark at ${width}px`, async ({ page }) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await openHome(page);
    for (const locale of ["id", "en"]) {
      if (locale === "en") {
        await page.getByRole("button", { name: /Switch language to English/i }).last().click();
      }
      for (const theme of ["light", "dark"]) {
        if (await page.locator("html").getAttribute("data-theme") !== theme) {
          await page.getByRole("button", { name: /Aktifkan mode|Switch to .* theme/i }).last().click();
        }
        await center(page, "ethos-quote");
        await expect(page.getByTestId("ethos-quote")).toHaveAttribute("data-ethos-state", "revealed");
        await page.getByTestId("ethos-quote").screenshot({ path: `.shots/ethos-${width}-${locale}-${theme}.png` });
        await center(page, "footer-wordmark");
        await expect(page.getByTestId("footer-wordmark")).toHaveAttribute("data-wordmark-state", "revealed");
        await captureFooter(page, `.shots/footer-${width}-${locale}-${theme}.png`);
        const track = page.locator("footer").getByRole("link", { name: locale === "id" ? "Lacak Tiket" : "Track Ticket", exact: true });
        await expect(track).toBeVisible();
        const box = await track.boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(44);
        await track.scrollIntoViewIfNeeded();
        expect(await track.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        })).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        const axe = await new AxeBuilder({ page }).include('[data-testid="ethos-quote"]').include("footer").analyze();
        expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
      }
    }
    // The shared footer survives client-side storefront navigation.
    await page.locator("footer").getByRole("link", { name: "Find Me", exact: true }).click();
    await expect(page).toHaveURL(/\/find-me$/);
    await center(page, "footer-wordmark");
    await expect(page.getByTestId("footer-wordmark")).toHaveAttribute("data-wordmark-state", "revealed");
    expect(errors).toEqual([]);
  });
}

test("fits the compact desktop layout and reveals the footer with reversible section layering", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHome(page);
  const footer = page.locator("footer");
  const wordmark = page.getByTestId("footer-wordmark");
  const stage = page.getByTestId("footer-reveal-stage");
  const slot = page.getByTestId("footer-reveal-slot");
  const height = await footer.evaluate((el) => el.getBoundingClientRect().height);
  expect(height).toBeGreaterThanOrEqual(760);
  expect(height).toBeLessThanOrEqual(830);
  await expect(footer.locator("h2")).toHaveCount(0);
  await expect(footer.locator("[data-footer-column]")).toHaveCount(3);
  await expect(footer).toHaveAttribute("data-footer-parallax", "active");

  const partialScroll = await slot.evaluate((el) => window.scrollY + el.getBoundingClientRect().top - window.innerHeight + 150);
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), partialScroll);
  await expect(stage).toHaveAttribute("data-footer-reveal", "pinned");
  await expect(wordmark).toHaveAttribute("data-wordmark-state", "ready");
  await page.screenshot({ path: ".shots/footer-reveal-partial-1440.png" });

  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await expect(wordmark).toHaveAttribute("data-wordmark-state", "revealed");
  await expect(footer).toHaveAttribute("data-footer-state", "revealed");
  await expect(stage).toHaveAttribute("data-footer-reveal", "flow");
  await page.screenshot({ path: ".shots/footer-compact-1440.png" });
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), partialScroll);
  await expect(stage).toHaveAttribute("data-footer-reveal", "pinned");
  // A wordmark leaving the screen does not reset while some of the footer is still visible.
  await expect(wordmark).toHaveAttribute("data-wordmark-state", "revealed");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(wordmark).toHaveAttribute("data-wordmark-state", "ready");

  await page.setViewportSize({ width: 1440, height: 600 });
  await expect(footer).toHaveAttribute("data-footer-parallax", "active");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(footer).toHaveAttribute("data-footer-parallax", "disabled");
});

for (const viewport of [{ width: 1440, height: 900 }, { width: 1836, height: 900 }, { width: 1440, height: 600 }]) {
  test(`FAQ uncovers a stationary footer and releases its full content at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openHome(page);
    const footer = page.locator("footer");
    const slot = page.getByTestId("footer-reveal-slot");
    const stage = page.getByTestId("footer-reveal-stage");
    await expect(footer).toHaveAttribute("data-footer-parallax", "active");
    const geometry = await slot.evaluate((el) => ({
      top: window.scrollY + el.getBoundingClientRect().top,
      anchor: Math.max(document.querySelector("header")!.getBoundingClientRect().height, window.innerHeight - el.getBoundingClientRect().height),
    }));
    const travel = viewport.height - geometry.anchor;
    const frames: { faqBottom: number; footerTop: number; exposed: number }[] = [];
    for (const progress of [0.3, 0.65]) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), geometry.top - viewport.height + travel * progress);
      await expect(stage).toHaveAttribute("data-footer-reveal", "pinned");
      await expect.poll(() => footer.evaluate((el) => el.getBoundingClientRect().top)).toBeCloseTo(geometry.anchor, 0);
      await expect.poll(() => page.evaluate(() => Math.abs(
        document.querySelector('[data-testid="footer-reveal-stage"]')!.getBoundingClientRect().top -
        document.querySelector('[data-testid="faq-section"]')!.getBoundingClientRect().bottom,
      ))).toBeLessThan(1);
      frames.push(await page.evaluate(() => ({
        faqBottom: document.querySelector('[data-testid="faq-section"]')!.getBoundingClientRect().bottom,
        footerTop: document.querySelector("footer")!.getBoundingClientRect().top,
        exposed: document.querySelector('[data-testid="footer-reveal-stage"]')!.getBoundingClientRect().height,
      })));
      const hits = await page.evaluate(() => {
        const edge = document.querySelector('[data-testid="faq-section"]')!.getBoundingClientRect().bottom;
        return {
          above: Boolean(document.elementFromPoint(20, edge - 5)?.closest('[data-testid="faq-section"]')),
          below: Boolean(document.elementFromPoint(20, edge + 5)?.closest("footer")),
        };
      });
      expect(hits).toEqual({ above: true, below: true });
      await page.screenshot({ path: `.shots/faq-footer-layer-${viewport.width}x${viewport.height}-${progress}.png` });
    }
    expect(frames[1].faqBottom).toBeLessThan(frames[0].faqBottom - 100);
    expect(Math.abs(frames[1].footerTop - frames[0].footerTop)).toBeLessThan(1);
    expect(frames[1].exposed).toBeGreaterThan(frames[0].exposed + 100);
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await expect(stage).toHaveAttribute("data-footer-reveal", "flow");
    const track = footer.getByRole("link", { name: "Lacak Tiket", exact: true });
    await track.scrollIntoViewIfNeeded();
    await expect(track).toBeInViewport();
    expect(await track.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    })).toBe(true);
    // Top-of-footer links remain reachable even when the footer is taller than the viewport.
    const first = footer.locator("nav a").first();
    await first.focus();
    await expect(first).toBeInViewport();
    await expect(footer).toHaveAttribute("data-footer-parallax", "disabled");
  });
}

test("recalculates the footer layer when an FAQ answer changes the preceding section height", async ({ page }) => {
  await page.setViewportSize({ width: 1836, height: 900 });
  await openHome(page);
  const faq = page.getByTestId("faq-section");
  const question = faq.getByRole("button").last();
  const slot = page.getByTestId("footer-reveal-slot");
  const oldTop = await slot.evaluate((el) => window.scrollY + el.getBoundingClientRect().top);
  await question.click();
  await expect(question).toHaveAttribute("aria-expanded", "true");
  await faq.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)));
  const newTop = await slot.evaluate((el) => window.scrollY + el.getBoundingClientRect().top);
  expect(newTop).toBeGreaterThan(oldTop + 20);
  await page.evaluate((top) => window.scrollTo({ top: top - window.innerHeight + 400, behavior: "instant" }), newTop);
  await expect(page.getByTestId("footer-reveal-stage")).toHaveAttribute("data-footer-reveal", "pinned");
  await expect.poll(() => page.evaluate(() => {
    const edge = document.querySelector('[data-testid="faq-section"]')!.getBoundingClientRect().bottom;
    const stage = document.querySelector('[data-testid="footer-reveal-stage"]')!.getBoundingClientRect().top;
    return Math.abs(edge - stage);
  })).toBeLessThan(1);
});

test("staggers glyphs left to right before showing the bottom row without a duplicate brand subtitle", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHome(page);
  const footer = page.locator("footer");
  const letters = footer.locator("[data-wordmark-letter]");
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await expect.poll(async () => {
    const offsets = await letters.evaluateAll((els) => els.map((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42));
    return offsets.at(-1)! - offsets[0];
  }).toBeGreaterThan(5);
  const offsets = await letters.evaluateAll((els) => els.map((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42));
  expect(offsets.every((offset, i) => i === 0 || offset >= offsets[i - 1])).toBe(true);
  await expect(footer.locator("[data-footer-subtitle]")).toHaveCount(0);
  await expect(footer.locator("[data-footer-bottom]")).toHaveCSS("opacity", "0");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const paused = await letters.evaluateAll((els) => els.map((el) => getComputedStyle(el).transform));
  await page.waitForTimeout(200);
  expect(await letters.evaluateAll((els) => els.map((el) => getComputedStyle(el).transform))).toEqual(paused);
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(footer).toHaveAttribute("data-footer-state", "revealed");
  await expect(footer.locator("[data-footer-bottom]")).toHaveCSS("opacity", "1");
});

test("keyboard focus immediately exposes clipped footer links and live reduced motion disables parallax", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHome(page);
  const footer = page.locator("footer");
  const firstLink = footer.locator("nav a").first();
  await firstLink.focus();
  await expect(footer).toHaveAttribute("data-footer-state", "revealed");
  await expect(page.getByTestId("footer-wordmark")).toHaveAttribute("data-wordmark-state", "revealed");
  expect(await firstLink.evaluate((el) => {
    const box = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
  })).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(footer).toHaveAttribute("data-footer-parallax", "disabled");
  await expect(page.getByTestId("footer-wordmark")).toHaveAttribute("data-wordmark-state", "static");
  for (const column of await footer.locator("[data-footer-column]").all()) {
    await expect(column).toHaveCSS("opacity", "1");
  }
});

test("keeps settled footer text contrast correct while partially revealed behind the previous section", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/find-me", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveClass(/is-loaded/);
  const footer = page.locator("footer");
  const top = await page.getByTestId("footer-reveal-slot").evaluate((el) => window.scrollY + el.getBoundingClientRect().top - window.innerHeight + 200);
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top);
  for (const column of await footer.locator("[data-footer-column]").all()) await expect(column).toHaveCSS("opacity", "1");
  const result = await new AxeBuilder({ page }).include("footer").analyze();
  expect(result.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
});
