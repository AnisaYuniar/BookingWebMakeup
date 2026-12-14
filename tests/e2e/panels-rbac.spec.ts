import path from "node:path";
import { expect, test } from "@playwright/test";

// Sign-out invalidates other sessions for the same seeded account.
test.describe.configure({ mode: "default" });

test.describe("Panel User, Panel Admin & RBAC E2E (Brave)", () => {
  test("CLIENT login -> /dashboard isolation -> blocked from /admin", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/login");
    await page.fill("#auth-email", "salsa.client@makeupbynicha.com");
    await page.fill("#auth-password", "NichaClient123!");
    await page.click('button[type="submit"]');

    await page.waitForURL("**/dashboard", { timeout: 20_000 });
    await expect(page.getByText("NCHA-SEED09")).toBeVisible();
    await expect(page.getByText("NCHA-SEED08")).toHaveCount(0);

    const sidebar = page.getByRole("navigation", { name: "Panel Klien" });
    await expect(
      sidebar.getByRole("link", { name: /Ringkasan & Progres/ }),
    ).toHaveAttribute("aria-current", "page");

    // Expired seed holds belong in history rather than the active-ticket overview.
    await sidebar.getByRole("link", { name: /Riwayat/ }).click();
    await expect(page.getByText("NCHA-SEED01")).toBeVisible();
    await expect(page.getByText("NCHA-SEED03")).toBeVisible();
    await expect(page.getByText("NCHA-SEED08")).toHaveCount(0);
    await sidebar.getByRole("link", { name: /Ringkasan & Progres/ }).click();

    // Book button navigates to in-dashboard Package List with Cart Order & Subtotal
    await page.getByTestId("dashboard-book-packages").click();
    await expect(
      page.getByRole("heading", { name: /Pilih Paket Makeup|Select Makeup Packages/i }),
    ).toBeVisible();
    const gradCard = page.getByTestId("dashboard-pkg-graduation");
    await gradCard.getByRole("button", { name: /Tambah ke Cart Order|Add to Cart Order/i }).click();
    await expect(page.getByTestId("dashboard-cart-subtotal")).toContainText(/275\.000/);
    await expect(page.getByTestId("dashboard-cart-checkout")).toHaveAttribute("href", "/book#schedule");

    await sidebar.getByRole("link", { name: /Booking Saya/ }).click();
    await expect(
      sidebar.getByRole("link", { name: /Booking Saya/ }),
    ).toHaveAttribute("aria-current", "page");

    await page.getByRole("button", { name: /Perlu Upload/ }).click();
    const ticket = page.locator("article").filter({ has: page.locator('input[type="file"]') }).first();
    const hasPayableBooking = await ticket.count() > 0;
    if (hasPayableBooking) {
      await expect(ticket.getByRole("img", { name: "QRIS Make Up by Nicha" })).toBeVisible();
      await ticket.getByLabel(/Foto Bukti Transfer/).setInputFiles(
        path.join(process.cwd(), "public", "images", "GRADUATION.JPG"),
      );
      await expect(ticket.getByRole("button", { name: "Kirim Bukti Transfer" })).toBeEnabled();
    } else {
      await expect(page.getByText("Belum ada pesanan pada kategori ini.")).toBeVisible();
    }
    await sidebar.getByRole("link", { name: /Riwayat/ }).click();
    await expect(page.getByRole("heading", { name: "Riwayat Pesanan" })).toBeVisible();
    await sidebar.getByRole("link", { name: "Rekening Pembayaran" }).click();
    await expect(page.getByRole("heading", { name: "Rekening Pembayaran Resmi" })).toBeVisible();
    await page.goBack();
    await page.goBack();
    await expect(page.getByRole("heading", { name: "Booking Saya" })).toBeVisible();
    await page.getByRole("button", { name: "Switch to English" }).click();
    await expect(page.getByRole("heading", { name: "My Bookings" })).toBeVisible();
    await page.getByRole("button", { name: "Toggle theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("button", { name: "Ganti ke Bahasa Indonesia" }).click();

    await page.goto("/admin");
    await page.waitForURL("**/dashboard", { timeout: 15_000 });
    await page.goto("/admin/orders");
    await page.waitForURL("**/dashboard", { timeout: 15_000 });

    expect(errors).toEqual([]);
  });

  test("ADMIN login -> /admin & all admin sub-menus work", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/login");
    await page.fill("#auth-email", "admin@makeupbynicha.com");
    await page.fill("#auth-password", "NichaAdmin123!");
    await page.click('button[type="submit"]');

    await page.waitForURL("**/admin", { timeout: 20_000 });
    await expect(
      page.getByRole("heading", { name: "Ringkasan Operasional Nicha" }),
    ).toBeVisible();
    await expect(page.getByTestId("admin-schedule-calendar")).toBeVisible();

    await page.getByRole("link", { name: /Verifikasi Order|Orders/i }).click();
    await page.waitForURL("**/admin/orders");
    await expect(page.getByText("NCHA-SEED02")).toBeVisible();
    await expect(page.getByText("NCHA-SEED08")).toBeVisible();

    await page.getByRole("link", { name: /Jam & Blokir Tanggal|Hours & Blocks/i }).click();
    await page.waitForURL("**/admin/schedule");
    await expect(page.getByText("Cuti Acara Keluarga (Seed Demo)")).toBeVisible();

    await page.getByRole("link", { name: /Paket|Packages/i }).click();
    await page.waitForURL("**/admin/packages");
    await expect(page.getByText("Manajemen Paket Makeup")).toBeVisible();

    await page.getByRole("link", { name: /Lookbook/i }).click();
    await page.waitForURL("**/admin/lookbook");
    await expect(page.getByText("Manajemen Galeri Lookbook")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("Full flow: Booking (dynamic slot + ref photo) -> /track/[code] -> Upload Proof -> Admin Approve", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    const sampleImage = path.join(
      process.cwd(),
      "public",
      "images",
      "GRADUATION.JPG",
    );

    // 1. Add package & book as guest
    await page.goto("/packages");
    await page
      .getByRole("button", { name: /Tambah ke Keranjang|Add to Bag/i })
      .first()
      .click();

    await page.goto("/book");
    await page.fill("#book-name", "E2E Guest Tester");
    await page.fill("#book-phone", "081234509876");
    await page.fill("#book-email", "guest.e2e@makeupbynicha.com");

    const offsetDays = 14 + Math.floor(Math.random() * 12);
    const validTarget = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const selectedMonth = (await page.locator("#book-date").inputValue()).slice(0, 7);
    if (selectedMonth !== validTarget.slice(0, 7)) await page.getByRole("button", { name: "Bulan berikutnya" }).click();
    await page.locator(`button[data-date="${validTarget}"]`).click();
    await page.getByRole("radio").and(page.locator(':enabled')).first().check();
    await page.locator("#book-references").setInputFiles(sampleImage);
    await page.getByRole("button", { name: /Lanjut ke Pembayaran|Continue to Payment/i }).click();
    await page.getByRole("button", { name: /DP 50%|50% Deposit/i }).click();

    const ticketHeading = page.locator("#track h3", { hasText: /^NCHA-/ });
    await expect(ticketHeading).toBeVisible({ timeout: 20_000 });
    await expect(
      page.locator('#track img[alt="QRIS Make Up by Nicha"]'),
    ).toBeVisible();
    const createdCode = (await ticketHeading.innerText()).trim();

    // 2. Open /track/[code] & upload payment proof as guest
    await page.goto(`/track/${createdCode}`);
    await page.waitForURL(`**/book?code=${createdCode}**`);
    await expect(page.locator("#track h3", { hasText: createdCode })).toBeVisible({
      timeout: 15_000,
    });

    await page
      .locator('#track input[placeholder*="email" i]')
      .fill("guest.e2e@makeupbynicha.com");
    await page.locator("#track-proof-file").setInputFiles(sampleImage);
    await page
      .locator("#track")
      .getByRole("button", { name: /Kirim Bukti Transfer|Submit Payment Proof/i })
      .click();

    await expect(
      page.getByText(/Menunggu Verifikasi Admin|Awaiting Admin Verification/i).first(),
    ).toBeVisible({ timeout: 20_000 });

    // 3. Login as ADMIN -> Approve order -> verify VERIFIED_PAID
    await page.goto("/login");
    await page.fill("#auth-email", "admin@makeupbynicha.com");
    await page.fill("#auth-password", "NichaAdmin123!");
    await page.click('button[type="submit"]');
    await page.waitForURL("**/admin", { timeout: 20_000 });

    await page.goto("/admin/orders");
    await page.locator('input[type="search"]').fill(createdCode);
    const card = page.locator("article", { hasText: createdCode });
    await expect(card).toBeVisible({ timeout: 15_000 });

    await card.getByRole("button", { name: /Approve & Kunci Slot/i }).click();
    await expect(
      page.getByText(new RegExp(`${createdCode} disetujui`)),
    ).toBeVisible({ timeout: 20_000 });
    await expect(card.getByText("VERIFIED_PAID")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("Register tab validation & signup flow", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/login");
    await page.getByRole("tab", { name: /Daftar|Register/i }).click();
    await page.fill("#auth-full-name", "Tester Baru");
    await page.fill("#auth-phone", "081200001111");
    await page.fill(
      "#auth-email",
      `e2e.reg.${Date.now()}@makeupbynicha.com`,
    );
    await page.fill("#auth-password", "NichaTest123!");
    await page.click('button[type="submit"]');

    // Either redirected to /dashboard (if autoconfirm) or confirmation status shown
    await expect
      .poll(
        async () => {
          const url = page.url();
          if (url.includes("/dashboard")) return "redirected";
          const status = await page
            .locator('p[role="status"]')
            .textContent()
            .catch(() => "");
          return status ? "status" : "pending";
        },
        { timeout: 15_000 },
      )
      .toMatch(/redirected|status/);

    expect(errors).toEqual([]);
  });

  test("Mobile responsiveness (390x844 & 360x640): zero horizontal overflow on User & Admin panels", async ({
    page,
  }) => {
    test.slow();
    const viewports = [
      { width: 390, height: 844 },
      { width: 360, height: 640 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);

      // Client dashboard
      await page.goto("/login");
      await page.fill("#auth-email", "salsa.client@makeupbynicha.com");
      await page.fill("#auth-password", "NichaClient123!");
      await page.click('button[type="submit"]');
      await page.waitForURL("**/dashboard", { timeout: 20_000 });

      const dashOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(dashOverflow, `/dashboard overflow at ${vp.width}px`).toBeLessThanOrEqual(0);

      const menu = page.getByRole("button", { name: /Buka menu|Open menu/i });
      await menu.click();
      const drawer = page.getByRole("dialog");
      await expect(drawer).toBeVisible();
      await expect(drawer.getByRole("button", { name: /Tutup menu|Close menu/i })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(drawer).toBeHidden();
      await expect(menu).toBeFocused();
      await menu.click();
      await drawer.getByRole("link", { name: /Rekening Pembayaran|Payment Accounts/i }).click();
      await expect(drawer).toBeHidden();
      await expect(page.getByRole("heading", { name: /Rekening Pembayaran Resmi|Official Payment Accounts/i })).toBeVisible();
      // Sign out and check all Admin routes
      await menu.click();
      await drawer.getByRole("button", { name: /^(Keluar|Sign Out)$/i }).click();
      await page.waitForURL("**/login", { timeout: 15_000 });
      await page.fill("#auth-email", "admin@makeupbynicha.com");
      await page.fill("#auth-password", "NichaAdmin123!");
      await page.click('button[type="submit"]');
      await page.waitForURL("**/admin", { timeout: 20_000 });

      for (const route of [
        "/admin",
        "/admin/orders",
        "/admin/schedule",
        "/admin/packages",
        "/admin/lookbook",
      ]) {
        await page.goto(route);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `${route} overflow at ${vp.width}px`).toBeLessThanOrEqual(0);
      }

      await menu.click();
      await drawer.getByRole("link", { name: /Jam & Blokir|Hours & Blocks|Jadwal|Schedule/i }).click();
      await page.waitForURL("**/admin/schedule");
      await expect(drawer).toBeHidden();
      await menu.click();
      // Sign out before next viewport iteration
      await drawer.getByRole("button", { name: /^(Keluar|Sign Out)$/i }).click();
      await page.waitForURL("**/login", { timeout: 15_000 });
    }
  });
});
