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
};

export type CartSummary = {
  itemCount: number;
  totalPriceIdr: number;
  totalDurationMinutes: number;
  bufferMinutes: number;
  totalBlockedMinutes: number;
};

const MAX_QTY = 10;

export function addCartItem(items: CartItem[], packageId: string): CartItem[] {
  const existing = items.find((item) => item.packageId === packageId);
  if (existing) {
    return items.map((item) =>
      item.packageId === packageId
        ? { ...item, quantity: Math.min(MAX_QTY, item.quantity + 1) }
        : item
    );
  }
  return [...items, { packageId, quantity: 1 }];
}

export function updateCartQuantity(
  items: CartItem[],
  packageId: string,
  quantity: number
): CartItem[] {
  if (quantity <= 0) {
    return removeCartItem(items, packageId);
  }
  const clamped = Math.min(MAX_QTY, Math.floor(quantity));
  return items.map((item) =>
    item.packageId === packageId ? { ...item, quantity: clamped } : item
  );
}

export function removeCartItem(items: CartItem[], packageId: string): CartItem[] {
  return items.filter((item) => item.packageId !== packageId);
}

export function summarizeCart(
  items: CartItem[],
  packages: readonly CartPackageRef[]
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
