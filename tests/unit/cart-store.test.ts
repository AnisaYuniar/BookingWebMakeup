import { describe, expect, it } from "vitest";
import {
  addCartItem,
  removeCartItem,
  summarizeCart,
  updateCartQuantity,
} from "@/lib/cart/cart-logic";
import { BOOKING_SLOT_MINUTES } from "@/lib/booking/constants";

const samplePackages = [
  {
    id: "pkg-bridal",
    slug: "bridal-signature",
    priceIdr: 3500000,
    durationMinutes: 120,
    bufferMinutes: 30,
  },
  {
    id: "pkg-bridesmaid",
    slug: "party-bridesmaid",
    priceIdr: 650000,
    durationMinutes: 60,
    bufferMinutes: 20,
  },
];

describe("cart-logic", () => {
  it("adds a new item and increments existing item quantity", () => {
    const first = addCartItem([], "pkg-bridal");
    expect(first).toEqual([{ packageId: "pkg-bridal", quantity: 1 }]);

    const second = addCartItem(first, "pkg-bridal");
    expect(second).toEqual([{ packageId: "pkg-bridal", quantity: 2 }]);
  });

  it("updates quantity and removes item when quantity drops to zero or below", () => {
    const items = [
      { packageId: "pkg-bridal", quantity: 1 },
      { packageId: "pkg-bridesmaid", quantity: 2 },
    ];
    expect(updateCartQuantity(items, "pkg-bridesmaid", 3)).toEqual([
      { packageId: "pkg-bridal", quantity: 1 },
      { packageId: "pkg-bridesmaid", quantity: 3 },
    ]);
    expect(updateCartQuantity(items, "pkg-bridesmaid", 0)).toEqual([
      { packageId: "pkg-bridal", quantity: 1 },
    ]);
    expect(removeCartItem(items, "pkg-bridal")).toEqual([
      { packageId: "pkg-bridesmaid", quantity: 2 },
    ]);
  });

  it("keeps one configured session regardless of quantities and package durations", () => {
    const items = [
      { packageId: "pkg-bridal", quantity: 1 },
      { packageId: "pkg-bridesmaid", quantity: 2 },
      { packageId: "unknown-id", quantity: 5 },
    ];

    const summary = summarizeCart(items, samplePackages);
    expect(summary).toEqual({
      itemCount: 3,
      totalPriceIdr: 4800000,
      totalDurationMinutes: BOOKING_SLOT_MINUTES,
      bufferMinutes: 0,
      totalBlockedMinutes: BOOKING_SLOT_MINUTES,
    });
  });
});
