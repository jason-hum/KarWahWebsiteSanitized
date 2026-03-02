import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { promoToDTO } from "@/lib/dto";

describe("promoToDTO", () => {
  it("serializes fixed-price product ids with cents suffix", () => {
    const promo = {
      id: "promo-1",
      code: "FIXED",
      type: "FIXED_PRICE",
      value: new Prisma.Decimal("10.5"),
      customerId: null,
      startsAt: new Date("2026-01-01T00:00:00.000Z"),
      endsAt: new Date("2026-01-02T00:00:00.000Z"),
      isActive: true,
      minSubtotalCents: null,
      maxDiscountCents: 999,
      allowedCustomerId: null,
      allowedPriceGroupCode: null,
      firstOrderOnly: false,
      maxRedemptions: null,
      maxRedemptionsPerCustomer: 3,
      notes: "note",
      createdAt: new Date("2026-01-01T10:00:00.000Z"),
      products: [
        { productId: "P1", fixedPriceCents: 345 },
        { productId: "P2", fixedPriceCents: null },
      ],
    } as never;

    const dto = promoToDTO(promo);

    expect(dto.type).toBe("FIXED_PRICE");
    expect(dto.value).toBe("10.5");
    expect(dto.productIds).toEqual(["P1:3.45", "P2"]);
    expect(dto.startsAt).toBe("2026-01-01T00:00:00.000Z");
    expect(dto.endsAt).toBe("2026-01-02T00:00:00.000Z");
    expect(dto.createdAt).toBe("2026-01-01T10:00:00.000Z");
  });

  it("leaves product ids untouched for non fixed-price promos", () => {
    const promo = {
      id: "promo-2",
      code: "PERCENT",
      type: "PERCENT_OFF",
      value: 15,
      customerId: null,
      startsAt: null,
      endsAt: null,
      isActive: true,
      minSubtotalCents: null,
      maxDiscountCents: null,
      allowedCustomerId: null,
      allowedPriceGroupCode: null,
      firstOrderOnly: false,
      maxRedemptions: null,
      maxRedemptionsPerCustomer: null,
      notes: null,
      createdAt: new Date("2026-01-01T10:00:00.000Z"),
      products: [{ productId: "P9", fixedPriceCents: 100 }],
    } as never;

    const dto = promoToDTO(promo);

    expect(dto.value).toBe("15");
    expect(dto.productIds).toEqual(["P9"]);
    expect(dto.startsAt).toBeNull();
    expect(dto.endsAt).toBeNull();
  });
});
