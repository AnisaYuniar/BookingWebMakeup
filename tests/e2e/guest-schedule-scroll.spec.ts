import { slotFixture } from "./helpers/slot-fixture";
import { expect, test, type Page } from "@playwright/test";

async function waitForEntrance(page: Page) {
  await expect(page.getByTestId("page-transition")).toHaveAttribute("data-phase", "idle");
  await expect(page.locator("html")).not.toHaveClass(/lenis-stopped/);
}

for (const width of [1440, 390]) {
  test(`guest can scroll the schedule after cart checkout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route("**/api/slots*", route => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(slotFixture(["07:00"])),
    }));
    await page.goto("/packages");
    await page.getByRole("button", { name: /Tambah ke Keranjang/i }).first().click();
    await page.getByRole("dialog").getByRole("link", { name: /Lanjut ke Reservasi/i }).click();
    await page.waitForURL("**/book#schedule");
    await expect(page.getByRole("list", { name: "Tahapan reservasi" }).locator('[aria-current="step"]')).toContainText("Pilih Jadwal");
    await expect(page.getByRole("heading", { name: "Formulir Pembuatan Jadwal" })).toBeVisible();
    await expect(page.getByText(/Graduation/i).first()).toBeVisible();
    const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(scrollHeight).toBeGreaterThan(800);
    await expect(page.locator("html")).not.toHaveClass(/lenis-stopped/);
    await page.mouse.move(width / 2, 400);
    await page.mouse.wheel(0, 600);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expect(page.getByRole("button", { name: "Lanjut ke Pembayaran" })).toBeAttached();
  });
}

test("direct and reloaded guest schedule pages remain scrollable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/book#schedule");
  await expect(page.getByRole("list", { name: "Tahapan reservasi" })).toBeVisible();
  await waitForEntrance(page);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.reload();
  await waitForEntrance(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test("scroll remains available through guest payment and ticket tracking", async ({ page }) => {
  test.setTimeout(45_000);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.route("**/api/slots*", route => route.fulfill({
    status: 200, contentType: "application/json",
    body: JSON.stringify(slotFixture(["07:00"])),
  }));
  const ticket = {
    code: "NCHA-SCROLL", customerName: "Local Guest", customerEmail: "guest@example.test", customerPhone: "081234567890",
    serviceLocation: "STUDIO", eventDate: "2026-12-20", startTime: "07:00", totalDurationMinutes: 95,
    totalAmountIdr: 275000, paymentMethodCode: "QRIS_STUDIO", paymentScheme: "FULL", payableNowIdr: 275000,
    status: "PENDING_PAYMENT", persistence: "database", items: [{ packageId: "pkg-graduation", name: "Graduation", quantity: 1, unitPriceIdr: 275000, unitDurationMinutes: 75 }],
    timeline: Array.from({ length: 6 }, (_, index) => ({ status: "PENDING_PAYMENT", note: `Pembaruan tiket ${index + 1}`, createdAt: new Date().toISOString() })),
    createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 7200000).toISOString(),
  };
  await page.route("**/api/bookings", route => route.fulfill({
    status: 201, contentType: "application/json",
    body: JSON.stringify({ ticket, accessToken: "scroll-token", checkout: { mode: "GUEST", href: "/guest/payment/NCHA-SCROLL?token=scroll-token" } }),
  }));
  await page.route("**/api/bookings/track*", route => route.fulfill({
    status: 200, contentType: "application/json", body: JSON.stringify({ ticket }),
  }));
  await page.route("**/api/bookings/proof", route => {
    ticket.status = "WAITING_VERIFICATION";
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.goto("/packages");
  await page.getByRole("button", { name: /Tambah ke Keranjang/i }).first().click();
  await page.getByRole("dialog").getByRole("link", { name: /Lanjut ke Reservasi/i }).click();
  await page.waitForURL("**/book#schedule");
  await page.locator("#book-name").fill("Local Guest");
  await page.locator("#book-phone").fill("081234567890");
  await page.locator("#book-email").fill("guest@example.test");
  await page.getByRole("radio", { name: /^07:00 WIB/ }).check();
  await page.getByRole("button", { name: "Lanjut ke Pembayaran" }).click();
  await page.waitForURL("**/guest/payment/NCHA-SCROLL");
  await expect(page.getByRole("heading", { name: "Pembayaran Tiket" })).toBeVisible();
  await waitForEntrance(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.getByLabel(/Bukti pembayaran/).setInputFiles({ name: "proof.png", mimeType: "image/png", buffer: Buffer.from("test") });
  await page.getByRole("button", { name: "Kirim Bukti Pembayaran" }).click();
  await page.waitForURL("**/track/NCHA-SCROLL");
  await expect(page.getByRole("heading", { name: "Perjalanan Tiket" })).toBeVisible();
  await waitForEntrance(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});
