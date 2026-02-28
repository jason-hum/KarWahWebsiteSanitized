import { unstable_cache } from "next/cache";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export const PROMOTIONS_CACHE_TAG = "promotions";
// Longer revalidation since promotions don't change as frequently
// Will be manually invalidated when admin makes changes
export const PROMOTIONS_CACHE_REVALIDATE = 3600; // 1 hour

type PromoProductData = {
  productId: string;
  fixedPriceCents: number | null;
};

export type ActivePromotion = {
  id: string;
  code: string;
  type: "PERCENT_OFF" | "FIXED_OFF" | "FIXED_PRICE";
  value: number;
  notes: string | null;
  startsAt: string | null; // ISO string after cache serialization
  endsAt: string | null; // ISO string after cache serialization
  minSubtotalCents: number | null;
  maxDiscountCents: number | null;
  allowedCustomerId: string | null;
  allowedPriceGroupCode: string | null;
  firstOrderOnly: boolean;
  maxRedemptions: number | null;
  maxRedemptionsPerCustomer: number | null;
  products: PromoProductData[];
  redemptionCount: number;
};

export type FixedPricePromoMap = Map<
  string, // productId
  {
    fixedPriceCents: number;
    promoCode: string;
    promoId: string;
  }
>;

/**
 * Fetch all active promotions from database
 * This is the raw database call that gets cached
 */
async function fetchActivePromotionsFromDB(): Promise<ActivePromotion[]> {
  const now = new Date();

  const promos = await prisma.promo.findMany({
    where: {
      isActive: true,
      AND: [
        {
          OR: [{ startsAt: null }, { startsAt: { lte: now } }],
        },
        {
          OR: [{ endsAt: null }, { endsAt: { gte: now } }],
        },
      ],
    },
    include: {
      products: {
        select: {
          productId: true,
          fixedPriceCents: true,
        },
      },
      redemptions: {
        select: {
          id: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return promos.map((promo) => ({
    id: promo.id,
    code: promo.code,
    type: promo.type as "PERCENT_OFF" | "FIXED_OFF" | "FIXED_PRICE",
    value: promo.value,
    notes: promo.notes,
    startsAt: promo.startsAt ? promo.startsAt.toISOString() : null,
    endsAt: promo.endsAt ? promo.endsAt.toISOString() : null,
    minSubtotalCents: promo.minSubtotalCents,
    maxDiscountCents: promo.maxDiscountCents,
    allowedCustomerId: promo.allowedCustomerId,
    allowedPriceGroupCode: promo.allowedPriceGroupCode,
    firstOrderOnly: promo.firstOrderOnly,
    maxRedemptions: promo.maxRedemptions,
    maxRedemptionsPerCustomer: promo.maxRedemptionsPerCustomer,
    products: promo.products.map((p) => ({
      productId: p.productId,
      fixedPriceCents: p.fixedPriceCents,
    })),
    redemptionCount: promo.redemptions.length,
  }));
}

/**
 * Get all active promotions with global caching
 * Invalidated manually when admin creates/updates/deletes promos
 */
export const getCachedActivePromotions = unstable_cache(
  fetchActivePromotionsFromDB,
  ["active-promotions"],
  {
    revalidate: PROMOTIONS_CACHE_REVALIDATE,
    tags: [PROMOTIONS_CACHE_TAG],
  }
);

/**
 * Build a lookup map for fixed-price promotions
 * Returns Map of productId -> { fixedPriceCents, promoCode, promoId }
 * 
 * Note: If multiple promos apply to same product, the first one (most recent) wins
 */
export async function getFixedPricePromoMap(): Promise<FixedPricePromoMap> {
  const promos = await getCachedActivePromotions();
  const map: FixedPricePromoMap = new Map();

  // Filter to only FIXED_PRICE promos
  const fixedPricePromos = promos.filter((p: ActivePromotion) => p.type === "FIXED_PRICE");

  for (const promo of fixedPricePromos) {
    for (const product of promo.products) {
      // Only add if product has a fixed price and not already in map
      if (product.fixedPriceCents !== null && !map.has(product.productId)) {
        map.set(product.productId, {
          fixedPriceCents: product.fixedPriceCents,
          promoCode: promo.code,
          promoId: promo.id,
        });
      }
    }
  }

  return map;
}

/**
 * Get active promotions filtered by customer eligibility
 * This is useful for displaying promotions on the promotions page
 */
export async function getActivePromotionsForCustomer(
  customerId: string | null,
  priceGroupCode: string | null
): Promise<ActivePromotion[]> {
  const allPromos = await getCachedActivePromotions();

  return allPromos.filter((promo: ActivePromotion) => {
    // Check customer restriction
    if (promo.allowedCustomerId) {
      if (!customerId || customerId !== promo.allowedCustomerId) {
        return false;
      }
    }

    // Check price group restriction
    if (promo.allowedPriceGroupCode) {
      if (!priceGroupCode || priceGroupCode !== promo.allowedPriceGroupCode) {
        return false;
      }
    }

    // Check max redemptions
    if (promo.maxRedemptions && promo.redemptionCount >= promo.maxRedemptions) {
      return false;
    }

    return true;
  });
}

/**
 * Invalidate the promotions cache
 * Call this whenever promotions are created, updated, deleted, or terminated
 */
export function invalidatePromotionsCache() {
  revalidateTag(PROMOTIONS_CACHE_TAG);
}
