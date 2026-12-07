"use client";

import dynamic from "next/dynamic";
import { useCart } from "@/lib/cart/cart-store";

const CartDrawer = dynamic(
  () => import("./CartDrawer").then((mod) => mod.CartDrawer),
  { ssr: false },
);

export function CartDrawerHost() {
  const { isDrawerOpen } = useCart();
  if (!isDrawerOpen) return null;
  return <CartDrawer />;
}
