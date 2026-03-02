import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUniqueMock, countMock } = vi.hoisted(() => ({
  findUniqueMock: vi.fn(),
  countMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    promo: {
      findUnique: findUniqueMock,
    },
    promoRedemption: {
      count: countMock,
    },
  },
}));

import { revalidateCartPromo } from "@/lib/cart/promo-revalidation";

type PromoLike = {
  id: string;
  code: string;
  isActive: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  customerId: string | null;
  allowedCustomerId: string | null;
  allowedPriceGroupCode: string | null;
  firstOrderOnly: boolean;
  maxRedemptions: number | null;
  maxRedemptionsPerCustomer: number | null;
  minSubtotalCents: number | null;
  type: "PERCENT_OFF" | "FIXED_OFF" | "FIXED_PRICE";
  value: number;
  maxDiscountCents: number | null;
  products: Array<{ productId: string; fixedPriceCents?: number | null }>;
};

function promo(partial: Partial<PromoLike> = {}): PromoLike {
  return {
    id: "promo-1",
    code: "SAVE",
    isActive: true,
    startsAt: null,
    endsAt: null,
    customerId: null,
    allowedCustomerId: null,
    allowedPriceGroupCode: null,
    firstOrderOnly: false,
    maxRedemptions: null,
    maxRedemptionsPerCustomer: null,
    minSubtotalCents: null,
    type: "PERCENT_OFF",
    value: 10,
    maxDiscountCents: null,
    products: [],
    ...partial,
  };
}

const customerId = "customer-1";
const userId = "user-1";

describe("revalidateCartPromo", () => {
  beforeEach(() => {
    findUniqueMock.mockReset();
    countMock.mockReset();
    countMock.mockResolvedValue(0);
  });

  it("looks up promo by uppercase code and returns null when missing", async () => {
    findUniqueMock.mockResolvedValue(null);

    const result = await revalidateCartPromo(
      "save",
      [{ item_number: "P1", qty: 1, unitPriceSnapshotCents: 500, item: null }],
      customerId,
      userId,
      null,
      false
    );

    expect(result).toBeNull();
    expect(findUniqueMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { code: "SAVE" },
      })
    );
  });

  it("returns null when customer gating fails", async () => {
    findUniqueMock.mockResolvedValue(
      promo({
        allowedCustomerId: "another-customer",
      })
    );

    const result = await revalidateCartPromo(
      "SAVE",
      [{ item_number: "P1", qty: 1, unitPriceSnapshotCents: 500, item: null }],
      customerId,
      userId,
      null,
      false
    );

    expect(result).toBeNull();
  });

  it("applies percent-off promo with max discount cap", async () => {
    findUniqueMock.mockResolvedValue(
      promo({
        type: "PERCENT_OFF",
        value: 50,
        maxDiscountCents: 700,
      })
    );

    const result = await revalidateCartPromo(
      "SAVE",
      [{ item_number: "P1", qty: 2, unitPriceSnapshotCents: 1000, item: null }],
      customerId,
      userId,
      null,
      false
    );

    expect(result).toEqual({ discountCents: 700 });
  });

  it("caps fixed-off discount at eligible subtotal", async () => {
    findUniqueMock.mockResolvedValue(
      promo({
        type: "FIXED_OFF",
        value: 5_000,
      })
    );

    const result = await revalidateCartPromo(
      "SAVE",
      [{ item_number: "P1", qty: 1, unitPriceSnapshotCents: 1200, item: null }],
      customerId,
      userId,
      null,
      false
    );

    expect(result).toEqual({ discountCents: 1200 });
  });

  it("calculates fixed-price discounts from targeted products", async () => {
    findUniqueMock.mockResolvedValue(
      promo({
        type: "FIXED_PRICE",
        products: [{ productId: "P1", fixedPriceCents: 600 }],
      })
    );

    const result = await revalidateCartPromo(
      "SAVE",
      [
        {
          item_number: "P1",
          qty: 2,
          unitPriceSnapshotCents: null,
          item: { selling_price: 12.34 },
        },
      ],
      customerId,
      userId,
      null,
      false
    );

    // unit is 1234 cents -> (1234 - 600) * 2 = 1268
    expect(result).toEqual({ discountCents: 1268 });
  });

  it("invalidates fixed-price promos when product fixed prices are missing", async () => {
    findUniqueMock.mockResolvedValue(
      promo({
        type: "FIXED_PRICE",
        products: [{ productId: "P1", fixedPriceCents: null }],
      })
    );

    const result = await revalidateCartPromo(
      "SAVE",
      [{ item_number: "P1", qty: 1, unitPriceSnapshotCents: 1000, item: null }],
      customerId,
      userId,
      null,
      false
    );

    expect(result).toBeNull();
  });

  it("invalidates targeted promos when cart has no matching products", async () => {
    findUniqueMock.mockResolvedValue(
      promo({
        type: "FIXED_PRICE",
        products: [{ productId: "P2", fixedPriceCents: 100 }],
      })
    );

    const result = await revalidateCartPromo(
      "SAVE",
      [{ item_number: "P1", qty: 1, unitPriceSnapshotCents: 500, item: null }],
      customerId,
      userId,
      null,
      false
    );

    expect(result).toBeNull();
  });

  it("invalidates promo when max redemptions is reached", async () => {
    findUniqueMock.mockResolvedValue(
      promo({
        maxRedemptions: 2,
      })
    );
    countMock.mockResolvedValue(2);

    const result = await revalidateCartPromo(
      "SAVE",
      [{ item_number: "P1", qty: 1, unitPriceSnapshotCents: 500, item: null }],
      customerId,
      userId,
      null,
      false
    );

    expect(result).toBeNull();
  });
});
