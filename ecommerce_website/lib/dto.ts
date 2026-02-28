import type { Promo, PromoType } from "@prisma/client";
import { Prisma } from "@prisma/client";

export type PromoDTO = {
  id: string;
  code: string;
  type: string;
  value: string;
  productIds: string[];
  customerId: string | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  minSubtotalCents: number | null;
  maxDiscountCents: number | null;
  allowedCustomerId: string | null;
  allowedPriceGroupCode: string | null;
  firstOrderOnly: boolean;
  maxRedemptions: number | null;
  maxRedemptionsPerCustomer: number | null;
  notes: string | null;
  createdAt: string;
};

export function promoToDTO(
  p: Promo & { products?: { productId: string; fixedPriceCents?: number | null }[] }
): PromoDTO {
  const productIds =
    p.products?.map((pp) => {
      if (p.type === ("FIXED_PRICE" as PromoType)) {
        const price = pp.fixedPriceCents;
        if (price === null || price === undefined) {
          return pp.productId;
        }
        return `${pp.productId}:${(price / 100).toFixed(2)}`;
      }
      return pp.productId;
    }) ?? [];

  return {
    ...p,
    type: String(p.type),
    value: Prisma.Decimal.isDecimal(p.value) ? p.value.toString() : String(p.value),
    productIds,
    startsAt: p.startsAt ? p.startsAt.toISOString() : null,
    endsAt: p.endsAt ? p.endsAt.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
  };
}
