"use client";

import React from "react";
import { Handbag, Moon, Sun } from "@phosphor-icons/react";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { useLocale } from "@/lib/i18n/context";
import { useCart } from "@/lib/cart/cart-store";

export function CornerUtilityPill() {
  const { theme, toggleTheme } = useTheme();
  const { locale, dict, toggleLocale } = useLocale();
  const { summary, openDrawer } = useCart();

  return (
    <div
      role="region"
      aria-label={locale === "id" ? "Pengaturan tampilan dan keranjang" : "Display controls and cart"}
      className="fixed bottom-4 right-4 z-40 flex items-center gap-1 rounded-full border border-hairline bg-elevated/90 p-1 shadow-lg backdrop-blur-md transition-colors sm:bottom-5 sm:right-5"
    >
      <button
        type="button"
        onClick={toggleLocale}
        title={
          locale === "id"
            ? "Switch language to English"
            : "Ubah bahasa ke Indonesia"
        }
        className="inline-flex h-8 min-w-[44px] items-center justify-center rounded-full px-2.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink transition-colors hover:bg-surface"
      >
        <span className={locale === "id" ? "font-semibold text-accent" : "text-muted"}>
          ID
        </span>
        <span className="mx-0.5 text-muted" aria-hidden="true">
          /
        </span>
        <span className={locale === "en" ? "font-semibold text-accent" : "text-muted"}>
          EN
        </span>
        <span className="sr-only">
          {locale === "id"
            ? " Switch language to English"
            : " Ubah bahasa ke Indonesia"}
        </span>
      </button>

      <button
        type="button"
        onClick={toggleTheme}
        aria-pressed={theme === "dark"}
        aria-label={
          theme === "dark"
            ? dict.nav.switchThemeToLight
            : dict.nav.switchThemeToDark
        }
        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface"
      >
        {theme === "dark" ? (
          <Sun size={15} weight="regular" aria-hidden="true" />
        ) : (
          <Moon size={15} weight="regular" aria-hidden="true" />
        )}
      </button>

      {summary.itemCount > 0 ? (
        <button
          type="button"
          onClick={openDrawer}
          title={dict.cta.openCart}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-blush px-2.5 text-xs font-medium text-accent transition-opacity hover:opacity-90"
        >
          <Handbag size={14} weight="regular" aria-hidden="true" />
          <span className="sr-only"> {dict.cta.openCart}</span>
          <span data-testid="cart-badge" className="tabular-nums font-mono text-[11px] font-semibold">
            {summary.itemCount}
          </span>
        </button>
      ) : null}
    </div>
  );
}
