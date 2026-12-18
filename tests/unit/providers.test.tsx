import { describe, it, expect, beforeEach } from "vitest";
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ThemeProvider, useTheme } from "@/lib/theme/ThemeProvider";
import { LocaleProvider, useLocale } from "@/lib/i18n/context";
import { CartProvider, useCart } from "@/lib/cart/cart-store";
import { BOOKING_SLOT_MINUTES } from "@/lib/booking/constants";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

function ThemeProbe() {
  const { theme, toggleTheme, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <button onClick={toggleTheme}>toggle</button>
      <button onClick={() => setTheme("dark")}>dark</button>
    </div>
  );
}

function LocaleProbe() {
  const { locale, dict, toggleLocale } = useLocale();
  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="hero-cta">{dict.cta.bookSession}</span>
      <button onClick={toggleLocale}>lang</button>
    </div>
  );
}

function CartProbe() {
  const { items, summary, isDrawerOpen, addPackage, updateQuantity, removePackage, closeDrawer } =
    useCart();
  return (
    <div>
      <span data-testid="count">{summary.itemCount}</span>
      <span data-testid="total">{summary.totalPriceIdr}</span>
      <span data-testid="blocked">{summary.totalBlockedMinutes}</span>
      <span data-testid="drawer">{isDrawerOpen ? "open" : "closed"}</span>
      <span data-testid="qty">{items[0]?.quantity ?? 0}</span>
      <button onClick={() => addPackage("pkg-graduation")}>add</button>
      <button onClick={() => updateQuantity("pkg-graduation", 2)}>inc</button>
      <button onClick={() => removePackage("pkg-graduation")}>rem</button>
      <button onClick={closeDrawer}>close</button>
    </div>
  );
}

describe("Client Providers", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    document.documentElement.lang = "id";
    container = document.createElement("div");
    document.body.innerHTML = "";
    document.body.appendChild(container);
    root = createRoot(container);
  });

  it("ThemeProvider defaults to light and persists theme changes", () => {
    act(() => {
      root.render(
        <ThemeProvider>
          <ThemeProbe />
        </ThemeProvider>,
      );
    });

    expect(container.querySelector('[data-testid="theme"]')?.textContent).toBe("light");

    const buttons = container.querySelectorAll("button");
    act(() => {
      buttons[0].click();
    });

    expect(container.querySelector('[data-testid="theme"]')?.textContent).toBe("dark");
    expect(localStorage.getItem("nicha-theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("LocaleProvider defaults to id and toggles to en updating document lang", () => {
    act(() => {
      root.render(
        <LocaleProvider>
          <LocaleProbe />
        </LocaleProvider>,
      );
    });

    expect(container.querySelector('[data-testid="locale"]')?.textContent).toBe("id");
    expect(container.querySelector('[data-testid="hero-cta"]')?.textContent).toBe("Reservasi Jadwal");

    act(() => {
      container.querySelector("button")?.click();
    });

    expect(container.querySelector('[data-testid="locale"]')?.textContent).toBe("en");
    expect(container.querySelector('[data-testid="hero-cta"]')?.textContent).toBe("Book Session");
    expect(localStorage.getItem("nicha-locale")).toBe("en");
    expect(document.documentElement.lang).toBe("en");
  });

  it("CartProvider persists cart items in localStorage and controls drawer state", () => {
    act(() => {
      root.render(
        <CartProvider>
          <CartProbe />
        </CartProvider>,
      );
    });

    const [addBtn, incBtn, remBtn, closeBtn] = Array.from(container.querySelectorAll("button"));

    expect(container.querySelector('[data-testid="count"]')?.textContent).toBe("0");
    expect(container.querySelector('[data-testid="drawer"]')?.textContent).toBe("closed");

    act(() => {
      addBtn.click();
    });

    expect(container.querySelector('[data-testid="count"]')?.textContent).toBe("1");
    expect(container.querySelector('[data-testid="drawer"]')?.textContent).toBe("open");
    expect(container.querySelector('[data-testid="total"]')?.textContent).toBe("275000");
    expect(container.querySelector('[data-testid="blocked"]')?.textContent).toBe(String(BOOKING_SLOT_MINUTES));
    expect(localStorage.getItem("nicha-cart")).toContain("pkg-graduation");

    act(() => {
      incBtn.click();
    });
    expect(container.querySelector('[data-testid="qty"]')?.textContent).toBe("2");

    act(() => {
      closeBtn.click();
    });
    expect(container.querySelector('[data-testid="drawer"]')?.textContent).toBe("closed");

    act(() => {
      remBtn.click();
    });
    expect(container.querySelector('[data-testid="count"]')?.textContent).toBe("0");
  });
});
