import { slotFixture } from "./helpers/slot-fixture";
import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`guest booking moves from schedule to payment and tracking at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      localStorage.setItem("nicha-cart", JSON.stringify([{ packageId: "pkg-graduation", quantity: 1 }]));
    });
    await page.route("**/api/slots*", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify(slotFixture(["07:00", "08:00"])),
    }));
    const ticket = {
      code: "NCHA-LOCAL01", customerName: "Local Guest", customerEmail: "guest@example.test", customerPhone: "081234567890",
      serviceLocation: "STUDIO", eventDate: "2026-12-20", startTime: "07:00", totalDurationMinutes: 95,
      totalAmountIdr: 275000, paymentMethodCode: "QRIS_STUDIO", paymentScheme: "FULL", payableNowIdr: 275000,
      status: "PENDING_PAYMENT", persistence: "database", items: [{ packageId: "pkg-graduation", name: "Graduation", quantity: 1, unitPriceIdr: 275000, unitDurationMinutes: 75 }],
      timeline: [], createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 7200000).toISOString(),
    };
    await page.route("**/api/bookings", route => route.fulfill({
      status: 201, contentType: "application/json",
      body: JSON.stringify({ accessToken: "guest-token", ticket,
        checkout: { mode: "guest", href: "/guest/payment/NCHA-LOCAL01?token=guest-token" } }),
    }));
    await page.route("**/api/bookings/track*", route => {
      if (route.request().method() === "POST") {
        const body = route.request().postDataJSON();
        if (body.token === "guest-token") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ticket }) });
        return route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ error: "Invalid token" }) });
      }
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ summary: {
        code: ticket.code, status: ticket.status, eventDate: ticket.eventDate, startTime: ticket.startTime,
      } }) });
    });
    let proofFields = "";
    await page.route("**/api/bookings/proof", async route => {
      proofFields = route.request().postData() ?? "";
      ticket.status = "WAITING_VERIFICATION";
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
    });

    await page.goto("/book#schedule");
    await expect(page.getByRole("group", { name: "Kalender tanggal acara" })).toBeVisible();
    await page.locator("#book-name").fill("Local Guest");
    await page.locator("#book-phone").fill("081234567890");
    await page.locator("#book-email").fill("guest@example.test");
    await page.getByRole("radio", { name: /^07:00 WIB/ }).check();
    await page.getByRole("button", { name: "Lanjut ke Pembayaran" }).click();
    await page.waitForURL("**/guest/payment/NCHA-LOCAL01");
    await expect(page.getByRole("region", { name: "Ringkasan tiket" })).toContainText("Local Guest");
    await expect(page).not.toHaveURL(/token=/);
    await page.reload();
    await expect(page.getByRole("region", { name: "Ringkasan tiket" })).toContainText("NCHA-LOCAL01");
    await page.getByText("DP 50%", { exact: true }).click();
    await expect(page.getByText(/137.500/).first()).toBeVisible();
    await page.getByLabel(/Bukti pembayaran/).setInputFiles({ name: "proof.png", mimeType: "image/png", buffer: Buffer.from("test") });
    await page.getByRole("button", { name: "Kirim Bukti Pembayaran" }).click();
    await page.waitForURL("**/track/NCHA-LOCAL01");
    await expect(page.getByRole("heading", { name: "Sedang Diverifikasi", exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Ringkasan tiket" })).toContainText("Local Guest");
    await expect(page.getByRole("list", { name: "Tahapan reservasi" })).toHaveCount(0);
    expect(proofFields).toContain("paymentMethodCode");
    expect(proofFields).toContain("QRIS_STUDIO");
    expect(proofFields).toContain("DP_50");
    expect(proofFields).toContain("guest-token");
  });
}

test("a claimed slot leaves the guest on schedule", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("nicha-cart", JSON.stringify([{ packageId: "pkg-graduation", quantity: 1 }])));
  await page.route("**/api/slots*", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(slotFixture(["07:00"])) }));
  await page.route("**/api/bookings", route => route.fulfill({ status: 409, contentType: "application/json", body: JSON.stringify({ error: "Jam tersebut sudah terisi" }) }));
  await page.goto("/book");
  await page.locator("#book-name").fill("Local Guest");
  await page.locator("#book-phone").fill("081234567890");
  await page.locator("#book-email").fill("guest@example.test");
  await page.getByRole("radio", { name: /^07:00 WIB/ }).check();
  await page.getByRole("button", { name: "Lanjut ke Pembayaran" }).click();
  await expect(page.getByText("Jam tersebut sudah terisi")).toBeVisible();
  await expect(page.locator("#book-name")).toBeVisible();
});

test("a code or wrong guest token never opens private ticket details", async ({ page }) => {
  await page.route("**/api/bookings/track*", route => {
    if (route.request().method() === "POST") {
      return route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ error: "Invalid token" }) });
    }
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ summary: {
      code: "NCHA-LOCAL01", status: "PENDING_PAYMENT",
    } }) });
  });
  const response = await page.goto("/track/NCHA-LOCAL01");
  expect(response?.headers()["referrer-policy"]).toBe("no-referrer");
  await expect(page.getByRole("heading", { name: "Menunggu Pembayaran", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Ringkasan tiket" })).toHaveCount(0);
  await expect(page.getByText("Local Guest")).toHaveCount(0);
  await page.goto("/guest/payment/NCHA-LOCAL01?token=wrong-token");
  await expect(page).not.toHaveURL(/token=/);
  await expect(page.getByRole("button", { name: "Kirim Bukti Pembayaran" })).toHaveCount(0);
});

test("a secret link opens in a fresh browser session and survives reload", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await context.route("**/api/bookings/track*", route => {
    if (route.request().method() === "POST" && route.request().postDataJSON().token === "guest-token") {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ticket: {
        code: "NCHA-LOCAL01", customerName: "Local Guest", customerEmail: "guest@example.test",
        customerPhone: "081234567890", serviceLocation: "STUDIO", eventDate: "2026-12-20",
        startTime: "07:00", totalDurationMinutes: 95, totalAmountIdr: 275000,
        paymentMethodCode: "QRIS_STUDIO", paymentScheme: "FULL", status: "PENDING_PAYMENT",
        persistence: "database", items: [], timeline: [], createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 7200000).toISOString(),
      } }) });
    }
    return route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ error: "Invalid token" }) });
  });
  await page.goto("/track/NCHA-LOCAL01?token=guest-token");
  await expect(page).not.toHaveURL(/token=/);
  await expect(page.getByRole("region", { name: "Ringkasan tiket" })).toContainText("Local Guest");
  await page.reload();
  await expect(page.getByRole("region", { name: "Ringkasan tiket" })).toContainText("Local Guest");
  await context.close();
});

test("an old payment bookmark forwards to the guest payment page", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("nicha-token-NCHA-LOCAL01", "guest-token"));
  await page.goto("/book?code=NCHA-LOCAL01#payment");
  await page.waitForURL("**/guest/payment/NCHA-LOCAL01");
});

test("an empty cart cannot create a booking and the calendar updates the date", async ({ page }) => {
  await page.route("**/api/slots*", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(slotFixture(["07:00"])) }));
  await page.goto("/book");
  await expect(page.getByRole("button", { name: "Lanjut ke Pembayaran" })).toBeDisabled();
  const calendar = page.getByRole("group", { name: "Kalender tanggal acara" });
  const firstDate = await page.locator("#book-date").inputValue();
  const nextMonth = calendar.getByRole("button", { name: "Bulan berikutnya" });
  if (await nextMonth.isEnabled()) {
    await nextMonth.click();
    await calendar.locator('button[data-date$="-01"]').click();
    expect((await page.locator("#book-date").inputValue()).slice(0, 7)).not.toBe(firstDate.slice(0, 7));
  } else {
    await calendar.locator('button[aria-pressed="false"]:not([disabled])').last().click();
    expect(await page.locator("#book-date").inputValue()).not.toBe(firstDate);
  }
});
