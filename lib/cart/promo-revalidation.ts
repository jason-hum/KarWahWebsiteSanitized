import { prisma } from "@/lib/prisma";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function snapshotUnitCents(item: { unitPriceSnapshotCents: number | null; item: any }) {
  const rawPrice =
    item.unitPriceSnapshotCents ??
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (item.item ? Number((item.item as any).selling_price ?? (item.item as any).base_price ?? 0) * 100 : 0);
  return Math.max(0, Math.round(rawPrice));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function computeSubtotal(items: { qty: number; unitPriceSnapshotCents: number | null; item: any }[]) {
  return items.reduce((acc, it) => acc + snapshotUnitCents(it) * (it.qty ?? 0), 0);
}

/**
 * Revalidates an applied promo code and recalculates the discount.
 * Returns null if the promo is no longer valid, otherwise returns the updated discount.
 */
export async function revalidateCartPromo(
  promoCode: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cartItems: any[],
  customerId: string,
  userId: string,
  priceGroupCode: string | null,
  hasPreviousOrders: boolean
): Promise<{ discountCents: number } | null> {
  try {
    const now = new Date();

    const promo = await prisma.promo.findUnique({
      where: { code: promoCode.toUpperCase() },
      include: { products: true },
    });

    if (!promo || !promo.isActive) {
      return null;
    }

    if (promo.startsAt && promo.startsAt > now) {
      return null;
    }

    if (promo.endsAt && promo.endsAt < now) {
      return null;
    }

    // Customer / account gating
    if (promo.customerId && promo.customerId !== customerId) {
      return null;
    }

    if (promo.allowedCustomerId && promo.allowedCustomerId !== customerId) {
      return null;
    }

    if (promo.allowedPriceGroupCode && promo.allowedPriceGroupCode !== priceGroupCode) {
      return null;
    }

    if (promo.firstOrderOnly && hasPreviousOrders) {
      return null;
    }

    const [totalRedemptions, userRedemptions] = await Promise.all([
      promo.maxRedemptions
        ? prisma.promoRedemption.count({ where: { promoId: promo.id } })
        : Promise.resolve(0),
      promo.maxRedemptionsPerCustomer
        ? prisma.promoRedemption.count({
            where: {
              promoId: promo.id,
              order: { userId },
            },
          })
        : Promise.resolve(0),
    ]);

    if (promo.maxRedemptions && totalRedemptions >= promo.maxRedemptions) {
      return null;
    }

    if (promo.maxRedemptionsPerCustomer && userRedemptions >= promo.maxRedemptionsPerCustomer) {
      return null;
    }

    const cartSubtotalCents = computeSubtotal(cartItems);

    if (promo.minSubtotalCents && cartSubtotalCents < promo.minSubtotalCents) {
      return null;
    }

    type PromoProductEntry = { productId: string; fixedPriceCents?: number | null };
    const promoProducts = promo.products as PromoProductEntry[] | undefined;
    const targetedProductIds = promoProducts?.map((p) => p.productId) ?? [];
    const fixedPriceMap = new Map(
      promoProducts?.map((p) => [p.productId, p.fixedPriceCents ?? null]) ?? []
    );

    if (promo.type === "FIXED_PRICE" && targetedProductIds.length === 0) {
      return null;
    }

    const eligibleItems = targetedProductIds.length
      ? cartItems.filter((it) => targetedProductIds.includes(it.item_number))
      : cartItems;

    if (targetedProductIds.length && !eligibleItems.length) {
      return null;
    }

    const eligibleSubtotalCents = computeSubtotal(eligibleItems);

    let discountCents = 0;

    if (promo.type === "PERCENT_OFF") {
      discountCents = Math.round((eligibleSubtotalCents * promo.value) / 100);
    } else if (promo.type === "FIXED_OFF") {
      discountCents = promo.value;
    } else if (promo.type === "FIXED_PRICE") {
      for (const entry of fixedPriceMap.values()) {
        if (entry === null) {
          return null;
        }
      }
      discountCents = eligibleItems.reduce((acc, item) => {
        const fixedPriceCents = fixedPriceMap.get(item.item_number);
        if (fixedPriceCents === null || fixedPriceCents === undefined) {
          return acc;
        }
        const unitPriceCents = snapshotUnitCents(item);
        const lineDiscount = Math.max(0, unitPriceCents - fixedPriceCents) * (item.qty ?? 0);
        return acc + lineDiscount;
      }, 0);
    }

    if (promo.maxDiscountCents && discountCents > promo.maxDiscountCents) {
      discountCents = promo.maxDiscountCents;
    }

    return {
      discountCents: Math.min(discountCents, eligibleSubtotalCents),
    };
  } catch {
    // If revalidation fails for any reason, remove the promo
    return null;
  }
}
