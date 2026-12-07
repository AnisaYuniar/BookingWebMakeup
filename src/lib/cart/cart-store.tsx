"use client";

import React, { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { servicePackages } from "@/data/packages";
import {
  addCartItem,
  removeCartItem,
  summarizeCart,
  updateCartQuantity,
  type CartItem,
  type CartSummary,
} from "@/lib/cart/cart-logic";

const CART_STORAGE_KEY = "nicha-cart";
const EMPTY_CART: CartItem[] = [];
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedParsed: CartItem[] = EMPTY_CART;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function parseCartJson(raw: string | null): CartItem[] {
  if (!raw) {
    return EMPTY_CART;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return EMPTY_CART;
    }

    const valid = parsed.filter(
      (entry): entry is CartItem =>
        Boolean(entry) &&
        typeof entry === "object" &&
        typeof (entry as CartItem).packageId === "string" &&
        typeof (entry as CartItem).quantity === "number" &&
        (entry as CartItem).quantity > 0,
    );
    return valid.length > 0 ? valid : EMPTY_CART;
  } catch {
    return EMPTY_CART;
  }
}

function getCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") {
    return EMPTY_CART;
  }

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(CART_STORAGE_KEY);
  } catch {
    return EMPTY_CART;
  }

  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedParsed = parseCartJson(raw);
  }

  return cachedParsed;
}

function writeCart(nextItems: CartItem[]) {
  const serialized = JSON.stringify(nextItems);
  cachedRaw = serialized;
  cachedParsed = nextItems.length > 0 ? nextItems : EMPTY_CART;

  try {
    window.localStorage.setItem(CART_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage errors
  }

  notifyListeners();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === "undefined") {
    return () => listeners.delete(listener);
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === CART_STORAGE_KEY) {
      cachedRaw = null;
      notifyListeners();
    }
  };

  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getServerSnapshot(): CartItem[] {
  return EMPTY_CART;
}

export interface CartContextValue {
  items: CartItem[];
  summary: CartSummary;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  addPackage: (packageId: string, openOnAdd?: boolean) => void;
  updateQuantity: (packageId: string, quantity: number) => void;
  removePackage: (packageId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, getCartSnapshot, getServerSnapshot);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((prev) => !prev), []);

  const addPackage = useCallback((packageId: string, openOnAdd = true) => {
    const next = addCartItem(getCartSnapshot(), packageId);
    writeCart(next);
    if (openOnAdd) {
      setIsDrawerOpen(true);
    }
  }, []);

  const updateQuantity = useCallback((packageId: string, quantity: number) => {
    const next = updateCartQuantity(getCartSnapshot(), packageId, quantity);
    writeCart(next);
  }, []);

  const removePackage = useCallback((packageId: string) => {
    const next = removeCartItem(getCartSnapshot(), packageId);
    writeCart(next);
  }, []);

  const clearCart = useCallback(() => {
    writeCart(EMPTY_CART);
  }, []);

  const summary = useMemo(() => summarizeCart(items, servicePackages), [items]);

  const value = useMemo(
    () => ({
      items,
      summary,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      addPackage,
      updateQuantity,
      removePackage,
      clearCart,
    }),
    [
      items,
      summary,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      addPackage,
      updateQuantity,
      removePackage,
      clearCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
