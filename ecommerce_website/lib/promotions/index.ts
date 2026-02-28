import { getFixedPricePromoMap, getCachedActivePromotions } from "./cache";
import type { ActivePromotion, FixedPricePromoMap } from "./cache";

export {
  getCachedActivePromotions,
  getFixedPricePromoMap,
  getActivePromotionsForCustomer,
  invalidatePromotionsCache,
  PROMOTIONS_CACHE_TAG,
  type ActivePromotion,
  type FixedPricePromoMap,
} from "./cache";

/**
 * Calculate the discounted price for a product if a fixed-price promo applies
 * Returns the promo price in cents, or null if no promo applies
 */
export function getPromoPrice(
  productId: string,
  regularPriceCents: number,
  promoMap: FixedPricePromoMap
): number | null {
  const promo = promoMap.get(productId);
  if (!promo) return null;

  const { fixedPriceCents } = promo;
  
  // Only return the promo price if it's actually a discount
  if (fixedPriceCents < regularPriceCents) {
    return fixedPriceCents;
  }

  return null;
}

/**
 * Get promo info for a specific product
 */
export function getPromoInfo(
  productId: string,
  promoMap: FixedPricePromoMap
): { fixedPriceCents: number; promoCode: string; promoId: string } | null {
  return promoMap.get(productId) || null;
}

/**
 * Check if a product has an active fixed-price promotion
 */
export function hasActivePromo(
  productId: string,
  promoMap: FixedPricePromoMap
): boolean {
  return promoMap.has(productId);
}

/**
 * Format promotion data for API responses
 * (Used by /api/promotions route)
 */
export async function formatPromotionsForAPI(
  promotions: ActivePromotion[],
  includeProducts: boolean = true
) {
  return promotions.map((promo) => {
    const hasProductRestrictions = promo.products && promo.products.length > 0;

    return {
      id: promo.id,
      code: promo.code,
      type: promo.type,
      value: promo.value,
      notes: promo.notes,
      startsAt: promo.startsAt, // Already ISO string from cache
      endsAt: promo.endsAt, // Already ISO string from cache
      minSubtotalCents: promo.minSubtotalCents,
      maxDiscountCents: promo.maxDiscountCents,
      firstOrderOnly: promo.firstOrderOnly,
      hasProductRestrictions,
      products: includeProducts && hasProductRestrictions ? promo.products : [],
      redemptionCount: promo.redemptionCount,
      maxRedemptions: promo.maxRedemptions,
    };
  });
}
