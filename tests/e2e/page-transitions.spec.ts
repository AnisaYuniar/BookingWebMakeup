import { expect, test, type Page } from "@playwright/test";

type TransitionSample = { phase: string; title: string };

async function observeTransitions(page: Page) {
  await page.addInitScript(() => {
    const state = window as unknown as Window & { transitionSamples: TransitionSample[] };
    state.transitionSamples = [];
    const observer = new MutationObserver(() => {
      const root = document.getElementById("page-transition");
      if (!root) return;
      const sample = { phase: root.dataset.phase ?? "", title: root.dataset.transitionTitle ?? "" };
      const last = state.transitionSamples.at(-1);
      if (!last || sample.phase !== last.phase || sample.title !== last.title) state.transitionSamples.push(sample);
    });
    observer.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-phase", "data-transition-title"] });
  });
}

async function idle(page: Page) {
  await expect(page.getByTestId("page-transition")).toHaveAttribute("data-phase", "idle", { timeout: 12_000 });
  await expect(page.locator("[data-transition-content]")).not.toHaveAttribute("inert", "");
}

async function samples(page: Page) {
  return page.evaluate(() => (window as unknown as Window & { transitionSamples: TransitionSample[] }).transitionSamples);
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`draws N from one thin open stroke before expanding, then erases its leading end at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    if (viewport.width < 1024) await page.addInitScript(() => localStorage.setItem("nicha-theme", "dark"));
    await page.goto("/");
    await idle(page);
    if (viewport.width < 1024) await page.getByRole("button", { name: "Menu", exact: true }).click();
    const nav = page.getByRole("navigation", { name: viewport.width < 1024 ? "Mobile navigation" : "Primary navigation" });
    await nav.getByRole("link", { name: "GALLERY", exact: true }).click();
    const stroke = page.locator("[data-transition-n]");
    await expect(stroke).toHaveAttribute("fill", "none");
    expect(await stroke.getAttribute("d")).not.toMatch(/z\s*$/i);
    const drawing = await page.waitForFunction(() => {
      const path = document.querySelector<SVGPathElement>("[data-transition-n]")!;
      const progress = 1 - Number(path.getAttribute("stroke-dashoffset")) / path.getTotalLength();
      if (document.getElementById("page-transition")!.dataset.phase !== "covering" || progress < 0.15 || progress > 0.65) return false;
      return { progress, width: Number(path.getAttribute("stroke-width")), color: document.querySelector("[data-transition-pigment]")!.getAttribute("fill") };
    });
    const drawn = await drawing.jsonValue();
    if (!drawn) throw new Error("The writing stroke was not sampled");
    expect(drawn.width).toBeLessThanOrEqual(3);
    await expect(page.getByTestId("page-transition")).toHaveAttribute("data-phase", "covered");
    if (viewport.width < 1024) expect(await page.locator("[data-transition-pigment]").getAttribute("fill")).not.toBe(drawn.color);
    const opening = await page.waitForFunction(() => {
      const path = document.querySelector<SVGPathElement>("[data-transition-n]")!;
      const erased = -Number(path.getAttribute("stroke-dashoffset")) / path.getTotalLength();
      return document.getElementById("page-transition")!.dataset.phase === "revealing" && erased > 0.1 && erased < 0.9;
    });
    expect(await opening.jsonValue()).toBe(true);
    await idle(page);
    await expect(page).toHaveURL(/\/lookbook$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test("initial entrance uses Nicha and the exact header font without duplicate loaders", async ({ page }) => {
  await observeTransitions(page);
  await page.goto("/");
  await idle(page);
  await expect(page.locator("#loader, #curtain")).toHaveCount(0);
  await expect(page.getByTestId("page-transition")).toHaveCount(1);
  expect((await samples(page)).some((sample) => sample.title === "Nicha" && sample.phase !== "idle")).toBe(true);
  const fonts = await page.evaluate(() => {
    const title = getComputedStyle(document.querySelector("[data-transition-label]")!);
    const header = getComputedStyle(document.querySelector('[aria-label="Nicha Home"]')!);
    return { title: [title.fontFamily, title.fontStyle, title.fontWeight, title.letterSpacing], header: [header.fontFamily, header.fontStyle, header.fontWeight] };
  });
  expect(fonts.title.slice(0, 3)).toEqual(fonts.header);
  expect(await page.locator("html").getAttribute("class")).toContain("is-loaded");
  await expect(page.locator("h1")).toBeVisible();
});

test("locks the newly initialized smooth scroller until the initial N has opened", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const during = await page.waitForFunction(() => {
    if (document.getElementById("page-transition")?.dataset.phase !== "revealing") return false;
    return { overflow: document.documentElement.style.overflow, stopped: document.documentElement.classList.contains("lenis-stopped") };
  });
  expect(await during.jsonValue()).toEqual({ overflow: "hidden", stopped: true });
  await idle(page);
  await expect(page.locator("html")).not.toHaveClass(/lenis-stopped/);
  await page.mouse.wheel(0, 500);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test("public navigation, browser history, and return Home use destination titles", async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await observeTransitions(page);
  await page.goto("/");
  await idle(page);
  for (const [menu, path, title] of [
    ["GALLERY", "/lookbook", "Gallery"], ["ARTIST", "/about", "Artist"],
    ["PACKAGES", "/packages", "Packages"], ["FIND ME", "/find-me", "Find Me"],
    ["HOME", "/", "Nicha"], ["RESERVE NOW", "/login", "Login"],
  ]) {
    await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: menu, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path.replaceAll("/", "\\/")}$`));
    await idle(page);
    await expect(page.getByTestId("page-transition")).toHaveAttribute("data-transition-title", title);
  }
  await page.goBack();
  await idle(page);
  await expect(page.getByTestId("page-transition")).toHaveAttribute("data-transition-title", "Nicha");
  await page.goForward();
  await idle(page);
  await expect(page.getByTestId("page-transition")).toHaveAttribute("data-transition-title", "Login");
  expect(errors).toEqual([]);
});

test("keeps the current page drawn until the N fully covers it before committing the destination", async ({ page }) => {
  await page.goto("/");
  await idle(page);
  await expect(page.locator("h1")).toBeVisible();
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "GALLERY", exact: true }).click();
  await expect(page.getByTestId("page-transition")).toHaveAttribute("data-phase", "covering");
  expect(new URL(page.url()).pathname).toBe("/");
  await expect(page.locator("h1")).toBeVisible({ timeout: 300 });
  await idle(page);
  await expect(page).toHaveURL(/\/lookbook$/);
});

test("checkout and tracking retain one overlay across standalone routes", async ({ page }) => {
  await page.goto("/");
  await idle(page);
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await page.locator("footer").getByRole("link", { name: "Reservasi Jadwal", exact: true }).click();
  await expect(page).toHaveURL(/\/book$/);
  await idle(page);
  await expect(page.getByTestId("page-transition")).toHaveAttribute("data-transition-title", "Book Session");
  await page.locator('a[href="/"]').first().click();
  await idle(page);
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await page.locator("footer").getByRole("link", { name: "Lacak Tiket", exact: true }).click();
  await expect(page).toHaveURL(/\/track$/);
  await idle(page);
  await expect(page.getByTestId("page-transition")).toHaveAttribute("data-transition-title", "Track Ticket");
  await expect(page.getByRole("heading", { name: "Lacak Tiket Anda" })).toBeVisible();
});

test("Back and Forward restore individual history entries even when Home repeats", async ({ page }) => {
  test.setTimeout(45_000);
  await page.goto("/");
  await idle(page);
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  await page.evaluate(() => window.scrollTo({ top: 500, behavior: "instant" }));
  await nav.getByRole("link", { name: "GALLERY", exact: true }).click();
  await idle(page);
  await page.evaluate(() => window.scrollTo({ top: 300, behavior: "instant" }));
  await nav.getByRole("link", { name: "HOME", exact: true }).click();
  await idle(page);
  await page.evaluate(() => window.scrollTo({ top: 1400, behavior: "instant" }));
  await nav.getByRole("link", { name: "ARTIST", exact: true }).click();
  await idle(page);
  for (const top of [1400, 300, 500]) {
    await page.goBack();
    await idle(page);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(top, 0);
  }
  await page.goForward();
  await idle(page);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(300, 0);
});

test("reduced motion and mobile navigation remain usable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await idle(page);
  await page.getByRole("button", { name: "Aktifkan mode gelap", exact: true }).last().click();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("link", { name: "GALLERY", exact: true }).click();
  await idle(page);
  await expect(page.getByTestId("page-transition")).toHaveAttribute("data-transition-title", "Gallery");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("keeps public links and the server-action login form available without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/login");
  await expect(page.getByTestId("page-transition")).toBeHidden();
  await expect(page.locator('form[method="POST"]')).toBeAttached();
  await expect(page.locator("#auth-email")).toBeEditable();
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "GALLERY", exact: true }).click();
  await expect(page).toHaveURL(/\/lookbook$/);
  await expect(page.locator("h1")).toBeVisible();
  await context.close();
});

test("failed authentication never displays Welcome and restores the form", async ({ page }) => {
  await observeTransitions(page);
  await page.goto("/login");
  await idle(page);
  await page.fill("#auth-email", "nobody.transition@example.test");
  await page.fill("#auth-password", "not-a-valid-password");
  await page.locator('form button[type="submit"]').click();
  await expect(page.locator("form [role=status]")).toBeVisible({ timeout: 20_000 });
  await idle(page);
  expect((await samples(page)).some((sample) => sample.title === "Welcome")).toBe(false);
  await expect(page.locator("#auth-email")).toBeEditable();
});

for (const account of [
  { role: "CLIENT", email: "salsa.client@makeupbynicha.com", password: "NichaClient123!", destination: "/dashboard" },
  { role: "ADMIN", email: "admin@makeupbynicha.com", password: "NichaAdmin123!", destination: "/admin" },
]) {
  test(`${account.role} authentication displays Welcome once and skips internal panel transitions`, async ({ page }) => {
    test.setTimeout(90_000);
    await observeTransitions(page);
    await page.goto("/login");
    await idle(page);
    await page.fill("#auth-email", account.email);
    await page.fill("#auth-password", account.password);
    await page.locator('form button[type="submit"]').click();
    await expect(page).toHaveURL(new RegExp(`${account.destination}$`), { timeout: 25_000 });
    await idle(page);
    await expect(page.getByTestId("page-transition")).toHaveAttribute("data-transition-title", "Welcome");
    const before = (await samples(page)).length;
    if (account.role === "CLIENT") await page.getByRole("navigation", { name: "Panel Klien" }).getByRole("link", { name: /Booking Saya/ }).click();
    else await page.getByRole("link", { name: /Verifikasi Order|Orders/i }).first().click();
    await expect(page.locator("h1, h2").first()).toBeVisible();
    await expect(page.getByTestId("page-transition")).toHaveAttribute("data-phase", "idle");
    expect((await samples(page)).slice(before).some((sample) => sample.phase !== "idle")).toBe(false);
    if (account.role === "CLIENT") {
      await page.goto("/track/NCHA-SEED04");
      await expect(page).toHaveURL(/\/dashboard\?view=bookings$/, { timeout: 25_000 });
      await idle(page);
    }
    await page.getByRole("link", { name: /Kembali ke Landing|Lihat Landing/ }).click();
    await idle(page);
    await expect(page.getByTestId("page-transition")).toHaveAttribute("data-transition-title", "Nicha");
    await page.getByRole("navigation", { name: "Primary navigation" }).locator('a[href="/login"], a[href="/dashboard"], a[href="/admin"]').click();
    await expect(page).toHaveURL(new RegExp(`${account.destination}$`), { timeout: 25_000 });
    await idle(page);
    await expect(page.getByTestId("page-transition")).toHaveAttribute("data-transition-title", account.role === "CLIENT" ? "Dashboard" : "Admin");
    await page.getByRole("button", { name: "Keluar", exact: true }).first().click();
    await expect(page).toHaveURL(/\/login$/, { timeout: 25_000 });
    await idle(page);
    await expect(page.getByTestId("page-transition")).toHaveAttribute("data-transition-title", "Login");
  });
}
