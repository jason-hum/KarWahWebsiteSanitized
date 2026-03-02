import { describe, expect, it } from "vitest";

import type { ActivePromotion, FixedPricePromoMap } from "@/lib/promotions";
import {
  formatPromotionsForAPI,
  getPromoInfo,
  getPromoPrice,
  hasActivePromo,
} from "@/lib/promotions";

function buildPromoMap(): FixedPricePromoMap {
  return new Map([
    [
      "P1",
      {
        fixedPriceCents: 500,
        promoCode: "SAVE",
        promoId: "promo-1",
      },
    ],
  ]);
}

function buildPromotion(partial: Partial<ActivePromotion> = {}): ActivePromotion {
  return {
    id: "promo-1",
    code: "SAVE10",
    type: "PERCENT_OFF",
    value: 10,
    notes: "Promo notes",
    startsAt: "2026-01-01T00:00:00.000Z",
    endsAt: "2026-12-31T23:59:59.000Z",
    minSubtotalCents: 1000,
    maxDiscountCents: 500,
    allowedCustomerId: null,
    allowedPriceGroupCode: null,
    firstOrderOnly: false,
    maxRedemptions: 100,
    maxRedemptionsPerCustomer: 1,
    products: [{ productId: "P1", fixedPriceCents: 500 }],
    redemptionCount: 3,
    ...partial,
  };
}

describe("promotion helpers", () => {
  it("returns promo price only when fixed price is lower than regular", () => {
    const promoMap = buildPromoMap();

    expect(getPromoPrice("P1", 800, promoMap)).toBe(500);
    expect(getPromoPrice("P1", 500, promoMap)).toBeNull();
    expect(getPromoPrice("P1", 300, promoMap)).toBeNull();
    expect(getPromoPrice("MISSING", 800, promoMap)).toBeNull();
  });

  it("reads promo info and active status from map", () => {
    const promoMap = buildPromoMap();

    expect(getPromoInfo("P1", promoMap)).toEqual({
      fixedPriceCents: 500,
      promoCode: "SAVE",
      promoId: "promo-1",
    });
    expect(getPromoInfo("MISSING", promoMap)).toBeNull();

    expect(hasActivePromo("P1", promoMap)).toBe(true);
    expect(hasActivePromo("MISSING", promoMap)).toBe(false);
  });

  it("formats API payload with product restrictions", async () => {
    const promotions = [buildPromotion()];

    const formatted = await formatPromotionsForAPI(promotions);

    expect(formatted).toEqual([
      {
        id: "promo-1",
        code: "SAVE10",
        type: "PERCENT_OFF",
        value: 10,
        notes: "Promo notes",
        startsAt: "2026-01-01T00:00:00.000Z",
        endsAt: "2026-12-31T23:59:59.000Z",
        minSubtotalCents: 1000,
        maxDiscountCents: 500,
        firstOrderOnly: false,
        hasProductRestrictions: true,
        products: [{ productId: "P1", fixedPriceCents: 500 }],
        redemptionCount: 3,
        maxRedemptions: 100,
      },
    ]);
  });

  it("omits products when includeProducts is false", async () => {
    const promotions = [
      buildPromotion({
        type: "FIXED_OFF",
        products: [{ productId: "P1", fixedPriceCents: null }],
      }),
    ];

    const formatted = await formatPromotionsForAPI(promotions, false);

    expect(formatted[0].hasProductRestrictions).toBe(true);
    expect(formatted[0].products).toEqual([]);
  });

  it("marks hasProductRestrictions false when promo has no products", async () => {
    const promotions = [buildPromotion({ products: [] })];

    const formatted = await formatPromotionsForAPI(promotions);

    expect(formatted[0].hasProductRestrictions).toBe(false);
    expect(formatted[0].products).toEqual([]);
  });
});
