import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const code = "NCHA-TEST01";
const ticket = {
  code, customerName: "Private Guest", customerEmail: "private@example.test", customerPhone: "08123456789",
  serviceLocation: "STUDIO", eventDate: "2026-12-20", startTime: "07:00", totalDurationMinutes: 95,
  totalAmountIdr: 275000, paymentMethodCode: "QRIS_STUDIO", paymentScheme: "FULL", status: "PENDING_PAYMENT",
  persistence: "database", items: [{ packageId: "pkg-graduation", name: "Graduation", quantity: 1, unitPriceIdr: 275000, unitDurationMinutes: 75 }],
  timeline: [{ status: "PENDING_PAYMENT", note: "Sesi dibuat.", createdAt: "2026-12-01T01:00:00.000Z" }],
  createdAt: "2026-12-01T01:00:00.000Z", expiresAt: new Date(Date.now() + 7_200_000).toISOString(),
};
async function idle(page: Page) {
  await expect(page.getByTestId("page-transition")).toHaveAttribute("data-phase", "idle", { timeout: 12_000 });
}
async function mock(page: Page, status = "PENDING_PAYMENT", privateAccess = false, timeline = true) {
  await page.route("**/api/bookings/track*", route => {
    if (route.request().method() === "POST") return route.fulfill({ status: privateAccess ? 200 : 403, contentType: "application/json", body: JSON.stringify(privateAccess ? { ticket: { ...ticket, status, timeline: timeline ? ticket.timeline : [] } } : { error: "Forbidden" }) });
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ summary: { code, status } }) });
  });
}

test("incoming tracking content waits behind N until its own entrance starts", async ({ page }) => {
  await page.goto("/track", { waitUntil: "domcontentloaded" });
  const frame = await page.waitForFunction(() => {
    if (document.getElementById("page-transition")?.dataset.phase !== "revealing") return false;
    return getComputedStyle(document.querySelector(".tracking-intro")!).opacity;
  });
  expect(await frame.jsonValue()).toBe("0");
  await idle(page);
  await expect(page.getByTestId("tracking-layout")).toHaveAttribute("data-track-motion", "revealed");
  await page.setViewportSize({ width: 1390, height: 880 });
  await page.screenshot({ path: ".shots/tracking/entrance-after-resize.png", fullPage: true });
  await expect(page.locator(".tracking-intro")).toHaveCSS("opacity", "1");
  await expect(page.locator(".tracking-search-card")).toHaveCSS("opacity", "1");
  await page.getByRole("link", { name: "Beranda", exact: true }).click();
  await expect(page.getByTestId("page-transition")).toHaveAttribute("data-phase", "covering");
  await expect(page.locator(".tracking-intro")).toHaveCSS("opacity", "1");
});

test("a slow ticket response receives an entrance after the page is already ready", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/bookings/track*", async route => { await gate; await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ summary: { code, status: "VERIFIED_PAID" } }) }); });
  try {
    await page.goto(`/track/${code}`);
    await idle(page);
    await expect(page.getByTestId("tracking-layout")).toHaveAttribute("data-track-motion", "revealed");
    release();
    await expect(page.getByTestId("tracking-layout")).toHaveAttribute("data-track-motion", "revealing");
    await expect(page.getByTestId("tracking-layout")).toHaveAttribute("data-track-motion", "revealed");
    await expect(page.getByRole("heading", { name: "Jadwal Terkonfirmasi" })).toBeVisible();
    await expect(page.locator(".tracking-detail-grid")).toHaveCSS("opacity", "1");
  } finally { release(); }
});

test("tracking is standalone and lookup normalizes the code without exposing private fields", async ({ page }) => {
  await mock(page);
  await page.goto("/track");
  await idle(page);
  await expect(page.getByTestId("tracking-layout")).toBeVisible();
  await expect(page.getByRole("list", { name: "Tahapan reservasi" })).toHaveCount(0);
  await page.getByLabel("Kode tiket", { exact: true }).fill("  ncha-test01  ");
  await page.getByRole("button", { name: "Cari Tiket", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/track/${code}$`));
  await idle(page);
  await expect(page.getByRole("heading", { name: "Menunggu Pembayaran", exact: true })).toBeVisible();
  await expect(page.getByText("Private Guest")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Perjalanan Tiket" })).toHaveCount(0);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Lanjutkan Pembayaran" })).toHaveCount(0);
});

test("secret access survives reload, supports refresh and clipboard, and links to a separate two-step payment page", async ({ page, context }) => {
  test.setTimeout(60_000);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await mock(page, "PENDING_PAYMENT", true);
  await page.goto(`/track/${code}?token=secret`);
  await idle(page);
  await expect(page).not.toHaveURL(/token=/);
  await expect(page.getByRole("region", { name: "Ringkasan tiket" })).toContainText("Private Guest");
  await expect(page.getByRole("heading", { name: "Perjalanan Tiket" })).toBeVisible();
  await expect(page.getByText("1 Des 2026, 08.00 WIB")).toBeVisible();
  await page.getByRole("button", { name: "Salin Tautan Tiket" }).click();
  await expect(page.getByText("Tautan tersalin", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(`track/${code}?token=secret`);
  await page.reload();
  await idle(page);
  await expect(page.getByRole("region", { name: "Ringkasan tiket" })).toContainText("Private Guest");
  const request = page.waitForRequest(req => req.url().endsWith("/api/bookings/track") && req.method() === "POST");
  await page.getByRole("button", { name: "Perbarui Status" }).click();
  await request;
  await expect(page.getByRole("button", { name: "Perbarui Status" })).toBeEnabled();
  await page.getByRole("link", { name: "Lanjutkan Pembayaran" }).click();
  await expect(page).toHaveURL(new RegExp(`/guest/payment/${code}$`), { timeout: 20_000 });
  await idle(page);
  await expect(page.getByRole("list", { name: "Tahapan reservasi" }).locator("li")).toHaveCount(2);
  await expect(page.getByTestId("tracking-layout")).toHaveCount(0);
  await expect(page.locator('input[type="file"]')).toBeAttached();
});

test("invalid secret tokens fall back to the public status", async ({ page }) => {
  await mock(page, "EXPIRED");
  await page.goto(`/track/${code}?token=wrong`);
  await idle(page);
  await expect(page).not.toHaveURL(/token=/);
  await expect(page.getByRole("heading", { name: "Tiket Kedaluwarsa" })).toBeVisible();
  await expect(page.getByText("Private Guest")).toHaveCount(0);
  expect(await page.evaluate(code => sessionStorage.getItem(`nicha-token-${code}`), code)).toBeNull();
});

test("blocked session storage keeps secret access through refresh and payment navigation", async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new Error("Storage unavailable"); };
    Storage.prototype.getItem = () => { throw new Error("Storage unavailable"); };
  });
  await mock(page, "PENDING_PAYMENT", true);
  await page.goto(`/track/${code}?token=secret`);
  await idle(page);
  await expect(page.getByText("Private Guest")).toBeVisible();
  await page.getByRole("button", { name: "Perbarui Status" }).click();
  await expect(page.getByText("Private Guest")).toBeVisible();
  await page.getByRole("link", { name: "Lanjutkan Pembayaran" }).click();
  await expect(page).toHaveURL(new RegExp(`/guest/payment/${code}$`), { timeout: 20_000 });
  await idle(page);
  await expect(page.getByRole("region", { name: "Ringkasan tiket" })).toContainText("Private Guest");
});

test("missing and unavailable tickets can be retried without a checkout shell", async ({ page }) => {
  let failure = 404;
  await page.route("**/api/bookings/track*", route => route.fulfill({ status: failure || 200, contentType: "application/json", body: JSON.stringify(failure ? { error: "failed" } : { summary: { code, status: "VERIFIED_PAID" } }) }));
  await page.goto(`/track/${code}`);
  await idle(page);
  await expect(page.getByRole("heading", { name: "Tiket belum ditemukan" })).toBeVisible();
  failure = 503;
  await page.getByRole("button", { name: "Coba Lagi" }).click();
  await expect(page.getByRole("heading", { name: "Kabar tiket belum dapat dimuat" })).toBeVisible();
  failure = 0;
  await page.getByRole("button", { name: "Coba Lagi" }).click();
  await expect(page.getByRole("heading", { name: "Jadwal Terkonfirmasi" })).toBeVisible();
});

test("all existing statuses use human-readable labels and terminal tickets have no payment action", async ({ page }) => {
  for (const [status, label] of Object.entries({ PENDING_PAYMENT: "Menunggu Pembayaran", WAITING_VERIFICATION: "Sedang Diverifikasi", PAYMENT_REJECTED: "Pembayaran Perlu Diperbaiki", VERIFIED_PAID: "Jadwal Terkonfirmasi", COMPLETED: "Sesi Selesai", CANCELLED: "Reservasi Dibatalkan", EXPIRED: "Tiket Kedaluwarsa" })) {
    await mock(page, status, true, false);
    await page.goto(`/track/${code}?token=secret`);
    await idle(page);
    await expect(page.getByRole("heading", { name: label, exact: true })).toBeVisible();
    await expect(page.getByText("Belum ada pembaruan perjalanan tiket.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Lanjutkan Pembayaran" })).toHaveCount(["PENDING_PAYMENT", "PAYMENT_REJECTED"].includes(status) ? 1 : 0);
    await page.unroute("**/api/bookings/track*");
  }
});

for (const width of [1440, 390]) {
  test(`editorial tracking is accessible in ID/EN, light/dark at ${width}px`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await mock(page, "VERIFIED_PAID", true);
    await page.goto("/track");
    await idle(page);
    for (const locale of ["id", "en"]) {
      if (locale === "en") await page.getByRole("button", { name: /Switch language to English/ }).click();
      for (const theme of ["light", "dark"]) {
        if (await page.locator("html").getAttribute("data-theme") !== theme) await page.getByRole("button", { name: /Aktifkan mode|Switch to .* theme/ }).click();
        await page.screenshot({ path: `.shots/tracking/search-${width}-${locale}-${theme}.png`, fullPage: true });
        if (width === 390) {
          await page.setViewportSize({ width, height: 480 });
          await page.getByRole("textbox").focus();
          await page.locator('button[type="submit"]').scrollIntoViewIfNeeded();
          await expect(page.locator('button[type="submit"]')).toBeInViewport();
          await page.setViewportSize({ width, height: 844 });
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollHeight <= document.querySelector('[data-testid="tracking-layout"]')!.getBoundingClientRect().height + 1)).toBe(true);
        const results = await new AxeBuilder({ page }).include('[data-testid="tracking-layout"]').analyze();
        expect(results.violations.filter(v => v.impact === "critical" || v.impact === "serious")).toEqual([]);
        await page.goto(`/track/${code}?token=secret`);
        await idle(page);
        await expect(page.getByText("Private Guest")).toBeVisible();
        await page.screenshot({ path: `.shots/tracking/detail-${width}-${locale}-${theme}.png`, fullPage: true });
        const details = await new AxeBuilder({ page }).include('[data-testid="tracking-layout"]').analyze();
        expect(details.violations.filter(v => v.impact === "critical" || v.impact === "serious")).toEqual([]);
        await page.goto("/track");
        await idle(page);
      }
    }
  });
}
