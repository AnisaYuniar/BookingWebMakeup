import { expect, test, type Page, type Route } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { slotFixture } from "./helpers/slot-fixture";

async function prepare(page: Page) {
  await page.addInitScript(() => localStorage.setItem("nicha-cart", JSON.stringify([{ packageId: "pkg-graduation", quantity: 1 }])));
}
async function idle(page: Page) {
  await expect(page.getByTestId("page-transition")).toHaveAttribute("data-phase", "idle");
}

test("calendar and time grid replace native controls and require a deliberate choice", async ({ page }) => {
  await prepare(page);
  await page.route("**/api/slots*", route => route.fulfill({ json: slotFixture() }));
  await page.goto("/book"); await idle(page);
  await expect(page.locator('input[type="date"], select#book-time')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Lanjut ke Pembayaran" })).toBeDisabled();
  const blocked = page.getByRole("radio", { name: /^07:30 WIB/ });
  await expect(blocked).toBeDisabled();
  await expect(blocked.locator("..")).toContainText("Sudah dipesan");
  await page.getByRole("radio", { name: /^07:00 WIB/ }).check();
  await expect(page.getByRole("button", { name: "Lanjut ke Pembayaran" })).toBeEnabled();
  await expect(page.getByRole("radio", { name: /^08:00 WIB/ })).not.toBeChecked();
  const current = page.locator('button[data-date][aria-pressed="true"]');
  const before = await page.locator("#book-date").inputValue();
  await current.focus(); await page.keyboard.press("ArrowRight");
  expect(await page.locator("#book-date").inputValue()).toBe(before);
  await page.keyboard.press("Space");
  await expect(page.locator("#book-date")).not.toHaveValue(before);
  await expect(page.getByRole("radio", { name: /^07:00 WIB/ })).toBeChecked();
});

test("changing duration or party size invalidates a previously selected time", async ({ page }) => {
  await prepare(page);
  await page.route("**/api/slots*", route => {
    const query = new URL(route.request().url()).searchParams;
    // Graduation (75m) + rest (60m); hydration may first request an empty-cart estimate.
    const same = Number(query.get("duration")) <= 135 && query.get("people") === "1";
    return route.fulfill({ json: slotFixture(same ? ["07:00"] : ["08:00"]) });
  });
  await page.goto("/book"); await idle(page);
  await page.getByRole("radio", { name: /^07:00 WIB/ }).check();
  await page.getByRole("button", { name: /Home Service \(/ }).click();
  await expect(page.getByText("Jam sebelumnya tidak tersedia lagi. Silakan pilih jam lain.")).toBeVisible();
  await expect(page.getByRole("radio", { name: /^07:00 WIB/ })).toBeDisabled();
  await expect(page.getByRole("radio", { name: /^08:00 WIB/ })).not.toBeChecked();
  await expect(page.getByRole("button", { name: "Lanjut ke Pembayaran" })).toBeDisabled();
  await page.getByRole("button", { name: "Studio Make Up by Nicha", exact: true }).click();
  await page.getByRole("radio", { name: /^07:00 WIB/ }).check();
  await page.getByRole("button", { name: "Tambah Graduation", exact: true }).click();
  await expect(page.getByRole("radio", { name: /^07:00 WIB/ })).toBeDisabled();
  await expect(page.getByRole("radio", { name: /^08:00 WIB/ })).not.toBeChecked();
  await expect(page.getByRole("button", { name: "Lanjut ke Pembayaran" })).toBeDisabled();
});

test("a failed availability request cannot offer hours and can be retried", async ({ page }) => {
  await prepare(page); let failing = true;
  await page.route("**/api/slots*", route => failing
    ? route.fulfill({ status: 503, json: { error: "Unavailable" } })
    : route.fulfill({ json: slotFixture() }));
  await page.goto("/book"); await idle(page);
  await expect(page.getByRole("radio")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Lanjut ke Pembayaran" })).toBeDisabled();
  failing = false;
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByRole("radio", { name: /^07:00 WIB/ })).toBeEnabled();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
});

test("a booking conflict refreshes hours and preserves customer fields", async ({ page }) => {
  await prepare(page); let conflict = false;
  await page.route("**/api/slots*", route => route.fulfill({ json: slotFixture(conflict ? ["08:00"] : ["07:00"]) }));
  await page.route("**/api/bookings", route => { conflict = true; return route.fulfill({ status: 409, json: { error: "Jam tersebut sudah terisi" } }); });
  await page.goto("/book"); await idle(page);
  await page.locator("#book-name").fill("Calendar Guest");
  await page.locator("#book-phone").fill("081234567890");
  await page.locator("#book-email").fill("calendar@example.test");
  await page.getByRole("radio", { name: /^07:00 WIB/ }).check();
  await page.getByRole("button", { name: "Lanjut ke Pembayaran" }).click();
  await expect(page.getByText("Jam tersebut sudah terisi")).toBeVisible();
  await expect(page.getByRole("radio", { name: /^07:00 WIB/ })).toBeDisabled();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  await expect(page.locator("#book-name")).toHaveValue("Calendar Guest");
  await expect(page.locator("#book-email")).toHaveValue("calendar@example.test");
});

test("closed days and full quota retain every disabled hour", async ({ page }) => {
  await prepare(page); let closed = true;
  await page.route("**/api/slots*", route => {
    const fixture = slotFixture([]);
    return route.fulfill({ json: { ...fixture, isOpen: !closed, remainingQuota: 0,
      slotOptions: fixture.slotOptions.map(slot => ({ ...slot, reason: closed ? "CLOSED" : "DAILY_QUOTA" })) } });
  });
  await page.goto("/book"); await idle(page);
  await expect(page.getByRole("radio")).toHaveCount(34);
  await expect(page.getByRole("radio").and(page.locator(":enabled"))).toHaveCount(0);
  await expect(page.getByRole("radio").first().locator("..")).toContainText("Studio tutup");
  closed = false;
  await page.locator('button[data-date]:not([disabled])[aria-pressed="false"]').first().click();
  await expect(page.getByRole("radio").first().locator("..")).toContainText("Kuota tidak cukup");
});

test("returning quickly to the original date cannot reuse unvalidated hours", async ({ page }) => {
  await prepare(page);
  let delay = false;
  const pending: Route[] = [];
  await page.route("**/api/slots*", route => {
    if (delay) { pending.push(route); return; }
    return route.fulfill({ json: slotFixture() });
  });
  await page.goto("/book"); await idle(page);
  await page.getByRole("radio", { name: /^07:00 WIB/ }).check();
  const original = await page.locator("#book-date").inputValue();
  delay = true;
  await page.locator('button[data-date][aria-pressed="true"]').focus();
  await page.keyboard.press("ArrowRight"); await page.keyboard.press("Space");
  await expect.poll(() => pending.length).toBe(1);
  await page.locator('button[data-date][aria-pressed="true"]').focus();
  await page.keyboard.press("ArrowLeft"); await page.keyboard.press("Space");
  await expect.poll(() => pending.length).toBe(2);
  await expect(page.locator("#book-date")).toHaveValue(original);
  await expect(page.getByRole("button", { name: "Lanjut ke Pembayaran" })).toBeDisabled();
  await expect(page.getByRole("radio")).toHaveCount(0);
  await pending[1].fulfill({ json: slotFixture(["08:00"]) });
  await expect(page.getByRole("radio", { name: /^07:00 WIB/ })).toBeDisabled();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
});

for (const width of [1440, 390]) {
  test(`schedule screenshots, focus, and axe in ID/EN light/dark at ${width}px`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await prepare(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route("**/api/slots*", route => route.fulfill({ json: slotFixture(["07:00", "07:30", "08:00", "08:30", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"]) }));
    await page.goto("/book"); await idle(page);
    for (const locale of ["id", "en"]) {
      for (const theme of ["light", "dark"]) {
        await page.evaluate(({ locale, theme }) => {
          localStorage.setItem("nicha-locale", locale);
          localStorage.setItem("nicha-theme", theme);
        }, { locale, theme });
        await page.reload(); await idle(page);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await page.getByRole("radio", { name: /^07:00 WIB/ }).check();
        const schedule = page.getByTestId("booking-schedule");
        await schedule.scrollIntoViewIfNeeded();
        await page.getByRole("radio", { name: /^07:00 WIB/ }).focus();
        await expect(page.getByRole("radio", { name: /^07:00 WIB/ })).toBeFocused();
        // Capture from the document top so offscreen fixed elements do not land
        // inside a full-page screenshot at the previous scroll offset.
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ path: `.shots/booking-picker/schedule-${width}-${locale}-${theme}.png`, fullPage: true });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        const result = await new AxeBuilder({ page }).include('[data-testid="booking-schedule"]').analyze();
        expect(result.violations).toEqual([]);
        const sizes = await schedule.locator(".booking-time-option").evaluateAll(elements => elements.map(element => element.getBoundingClientRect().height));
        expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44);
      }
    }
  });
}
