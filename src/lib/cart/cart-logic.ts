export type CartItem = {
  packageId: string;
  quantity: number;
};

export type CartPackageRef = {
  id: string;
  slug: string;
  priceIdr: number;
  durationMinutes: number;
  bufferMinutes: number;
  isAddOn?: boolean;
};

export type CartSummary = {
  itemCount: number;
  totalPriceIdr: number;
  totalDurationMinutes: number;
  bufferMinutes: number;
  totalBlockedMinutes: number;
};

const MAX_QTY = 10;
export const MAX_DAILY_PEOPLE = 5;
export const DEFAULT_MAX_PACKAGE_QTY = 2;
export const EXTENDED_QTY_PACKAGE_IDS = new Set([
  "pkg-wedding-guest",
  "pkg-gradu-family",
]);

export function getMaxQuantityForPackage(
  packageId: string,
  isAddOn = false,
): number {
  if (isAddOn || EXTENDED_QTY_PACKAGE_IDS.has(packageId)) {
    return MAX_DAILY_PEOPLE;
  }
  return DEFAULT_MAX_PACKAGE_QTY;
}

export function addCartItem(
  items: CartItem[],
  packageId: string,
  maxQty = MAX_QTY,
): CartItem[] {
  const existing = items.find((item) => item.packageId === packageId);
  if (existing) {
    return items.map((item) =>
      item.packageId === packageId
        ? { ...item, quantity: Math.min(maxQty, item.quantity + 1) }
        : item,
    );
  }
  return [...items, { packageId, quantity: 1 }];
}

export function updateCartQuantity(
  items: CartItem[],
  packageId: string,
  quantity: number,
  maxQty = MAX_QTY,
): CartItem[] {
  if (quantity <= 0) {
    return removeCartItem(items, packageId);
  }
  const clamped = Math.min(maxQty, Math.floor(quantity));
  return items.map((item) =>
    item.packageId === packageId ? { ...item, quantity: clamped } : item,
  );
}

export function removeCartItem(items: CartItem[], packageId: string): CartItem[] {
  return items.filter((item) => item.packageId !== packageId);
}

export function countMainServicePeople(
  items: CartItem[],
  packages: readonly CartPackageRef[],
): number {
  const packageMap = new Map(packages.map((pkg) => [pkg.id, pkg]));
  let people = 0;
  for (const item of items) {
    if (item.quantity <= 0) continue;
    const pkg = packageMap.get(item.packageId);
    if (!pkg || pkg.isAddOn) continue;
    people += item.quantity;
  }
  return people;
}

export function validateCartRules(
  items: CartItem[],
  packages: readonly CartPackageRef[],
): { ok: true } | { ok: false; messageId: string; messageEn: string } {
  const packageMap = new Map(packages.map((pkg) => [pkg.id, pkg]));
  let mainPeople = 0;

  for (const item of items) {
    if (item.quantity <= 0) continue;
    const pkg = packageMap.get(item.packageId);
    if (!pkg) continue;

    const maxQty = getMaxQuantityForPackage(pkg.id, Boolean(pkg.isAddOn));
    if (item.quantity > maxQty) {
      return {
        ok: false,
        messageId: `Paket ini maksimal ${maxQty} qty per pesanan. Hanya Wedding Guest dan Gradu Family yang dapat lebih dari 2.`,
        messageEn: `This package allows at most ${maxQty} qty per booking. Only Wedding Guest and Gradu Family allow more than 2.`,
      };
    }

    if (!pkg.isAddOn) {
      mainPeople += item.quantity;
    }
  }

  if (mainPeople > MAX_DAILY_PEOPLE) {
    return {
      ok: false,
      messageId: `Maksimal ${MAX_DAILY_PEOPLE} orang dalam 1 hari pemesanan.`,
      messageEn: `Maximum ${MAX_DAILY_PEOPLE} people per day allowed.`,
    };
  }

  return { ok: true };
}

export function summarizeCart(
  items: CartItem[],
  packages: readonly CartPackageRef[],
): CartSummary {
  const packageMap = new Map(packages.map((pkg) => [pkg.id, pkg]));
  let itemCount = 0;
  let totalPriceIdr = 0;
  let totalDurationMinutes = 0;
  let bufferMinutes = 0;

  for (const item of items) {
    if (item.quantity <= 0) continue;
    const pkg = packageMap.get(item.packageId);
    if (!pkg) continue;
    itemCount += item.quantity;
    totalPriceIdr += pkg.priceIdr * item.quantity;
    totalDurationMinutes += pkg.durationMinutes * item.quantity;
    bufferMinutes = Math.max(bufferMinutes, pkg.bufferMinutes);
  }

  return {
    itemCount,
    totalPriceIdr,
    totalDurationMinutes,
    bufferMinutes,
    totalBlockedMinutes: totalDurationMinutes + bufferMinutes,
  };
}
