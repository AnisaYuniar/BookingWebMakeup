"use client";

import { usePageTransition } from "@/components/transitions/context";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarCheck,
  CalendarX,
  House,
  Images,
  Package,
  Receipt,
  UserCircle,
} from "@phosphor-icons/react";
import { useLocale } from "@/lib/i18n/context";
import type { UserProfile } from "@/lib/auth/session";
import {
  PanelSideNavShell,
  type PanelNavItem,
  type PanelSecondaryLink,
} from "@/components/panel/PanelSideNavShell";

const ADMIN_LINKS = [
  {
    id: "overview",
    href: "/admin",
    labelId: "Dashboard & Jadwal",
    labelEn: "Dashboard & Schedule",
    icon: CalendarCheck,
  },
  {
    id: "orders",
    href: "/admin/orders",
    labelId: "Verifikasi Order",
    labelEn: "Orders",
    icon: Receipt,
  },
  {
    id: "schedule",
    href: "/admin/schedule",
    labelId: "Jam & Blokir Tanggal",
    labelEn: "Hours & Blocks",
    icon: CalendarX,
  },
  {
    id: "packages",
    href: "/admin/packages",
    labelId: "Paket Layanan",
    labelEn: "Packages",
    icon: Package,
  },
  {
    id: "lookbook",
    href: "/admin/lookbook",
    labelId: "Lookbook",
    labelEn: "Lookbook",
    icon: Images,
  },
] as const;

export function AdminShell({
  profile,
  waitingOrdersCount = 0,
  children,
}: {
  profile: UserProfile;
  waitingOrdersCount?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { navigate } = usePageTransition();
  const { locale } = useLocale();
  const id = locale === "id";

  const handleSignOut = async () => {
    const { createClient } = await import("@/utils/supabase/client");
    const supabase = createClient();
    await supabase.auth.signOut();
    await navigate("/login");
    router.refresh();
  };

  const navItems: PanelNavItem[] = ADMIN_LINKS.map((item) => {
    const Icon = item.icon;
    const active =
      item.href === "/admin"
        ? pathname === "/admin"
        : pathname.startsWith(item.href);

    return {
      id: item.id,
      href: item.href,
      label: id ? item.labelId : item.labelEn,
      icon: <Icon size={20} />,
      active,
      badge:
        item.id === "orders" && waitingOrdersCount > 0
          ? waitingOrdersCount
          : undefined,
    };
  });

  const activeNav = navItems.find((item) => item.active);

  const secondaryLinks: PanelSecondaryLink[] = [
    {
      href: "/",
      label: id ? "Lihat Landing" : "View Landing",
      icon: <House size={18} />,
      testId: "admin-back-landing",
    },
    {
      href: "/dashboard",
      label: id ? "Panel User" : "Client Panel",
      icon: <UserCircle size={18} />,
    },
  ];

  return (
    <PanelSideNavShell
      brandHref="/admin"
      consoleLabel="Admin Console"
      navAriaLabel="Admin navigation"
      mobileTitle={activeNav?.label ?? "Admin"}
      profile={profile}
      items={navItems}
      secondaryLinks={secondaryLinks}
      onSignOut={handleSignOut}
    >
      {children}
    </PanelSideNavShell>
  );
}
