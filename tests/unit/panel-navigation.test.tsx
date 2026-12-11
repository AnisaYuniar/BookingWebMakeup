import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { AdminShell } from "@/components/admin/AdminShell";
import { ThemeProvider } from "@/lib/theme/ThemeProvider";
import { LocaleProvider } from "@/lib/i18n/context";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/orders",
  useRouter: () => ({}),
}));

it("renders the admin workspace with the current destination and an accessible mobile menu", () => {
  const markup = renderToStaticMarkup(
    <ThemeProvider>
      <LocaleProvider>
        <AdminShell profile={{ id: "admin", name: "Nicha", email: "test@example.com", phone: null, role: "ADMIN" }}>
          <h1>Verifikasi Order</h1>
        </AdminShell>
      </LocaleProvider>
    </ThemeProvider>,
  );
  const page = new DOMParser().parseFromString(markup, "text/html");
  const navLinks = Array.from(page.querySelectorAll("aside nav a"));
  expect(page.querySelector('aside nav a[aria-current="page"]')?.getAttribute("href")).toBe("/admin/orders");
  expect(navLinks).toHaveLength(5);
  for (const link of navLinks) {
    expect(link.textContent?.trim().length).toBeGreaterThan(0);
  }
  expect(page.querySelector('button[aria-haspopup="dialog"]')?.getAttribute("aria-expanded")).toBe("false");
  expect(page.querySelector('[data-testid="panel-sidebar-toggle"]')?.getAttribute("aria-expanded")).toBe("false");
});
