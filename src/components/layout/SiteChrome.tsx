"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { CornerNav } from "@/components/layout/CornerNav";
import { CornerUtilityPill } from "@/components/layout/CornerUtilityPill";
import { CartDrawerHost } from "@/components/cart/CartDrawerHost";
import { FooterFinale } from "@/components/layout/FooterFinale";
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
      <div id="cursor" aria-hidden="true">
        <span data-cursor-label />
      </div>

      <CornerNav />
      <CornerUtilityPill />
      <CartDrawerHost />
      <main id="main" tabIndex={-1} className="pt-[var(--nav-height)]">
        {children}
      </main>
      {hideFooter ? null : <FooterFinale />}
    </>
  );
}
