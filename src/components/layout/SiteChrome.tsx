"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { CornerNav } from "@/components/layout/CornerNav";
import { CornerUtilityPill } from "@/components/layout/CornerUtilityPill";
import { CartDrawerHost } from "@/components/cart/CartDrawerHost";
import { FooterFinale } from "@/components/layout/FooterFinale";
import { Motion } from "@/components/Motion";
import { site } from "@/data/site";
import { isStandaloneRoute } from "@/lib/standalone-route";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStandalonePanel = isStandaloneRoute(pathname);
  const hideFooter =
    pathname === "/packages" ||
    (pathname?.startsWith("/packages/") ?? false) ||
    pathname === "/login";

  if (isStandalonePanel) {
    return <>{children}</>;
  }

  return (
    <>
      <div id="curtain" aria-hidden="true">
        <div className="curtain__panel" />
      </div>

      <div id="cursor" aria-hidden="true">
        <span data-cursor-label />
      </div>

      <div id="loader" role="status" aria-label="Memuat atelier">
        <div className="flex items-end justify-between overflow-hidden">
          <span
            className="font-serif text-2xl italic tracking-[-0.01em]"
            data-loader-out
          >
            {site.name}
          </span>
          <span
            className="font-mono text-sm tabular-nums tracking-[0.06em]"
            data-loader-out
            data-loader-count
          >
            000
          </span>
        </div>
        <div
          className="mt-4 h-px w-full origin-left scale-x-0 bg-current"
          data-loader-bar
        />
      </div>

      <CornerNav />
      <CornerUtilityPill />
      <CartDrawerHost />
      <main id="main" tabIndex={-1} className="pt-[var(--nav-height)]">
        {children}
      </main>
      {hideFooter ? null : <FooterFinale />}
      <Motion />
    </>
  );
}
