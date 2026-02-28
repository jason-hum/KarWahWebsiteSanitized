"use server";
import type { CartItem, Product } from "@prisma/client";

import { getUnitPricesForCustomerProducts } from "@/lib/pricing/customer-pricing";
import { normalizeProductMedia } from "@/lib/products";

type CartItemWithProduct = CartItem & {
  item: Product | null;
};

export type EnrichedCartItem = CartItemWithProduct & {
  availableQty: number | null;
  isAvailable: boolean;
};

export async function enrichCartItems(
  items: CartItemWithProduct[],
  customerId: string
): Promise<EnrichedCartItem[]> {
  if (!items.length) {
    return [];
  }

  const priceMap = await getUnitPricesForCustomerProducts(
    customerId,
    items.map((it) => it.item_number)
  );

  return items.map((cartItem) => {
    const latestPrice = priceMap.get(cartItem.item_number) ?? null;
    const isAltSelection =
      !!cartItem.uom_snap &&
      !!cartItem.item?.alt_selling_unit &&
      cartItem.uom_snap === cartItem.item.alt_selling_unit;
    const availableQty = cartItem.item?.inventory_qty ?? null;
    const isAvailable = Boolean(cartItem.item) && (availableQty == null ? true : availableQty > 0);
    const item = cartItem.item ? normalizeProductMedia(cartItem.item) : null;

    const unitPriceCents =
      isAltSelection && cartItem.unitPriceSnapshotCents != null
        ? cartItem.unitPriceSnapshotCents
        : latestPrice ?? cartItem.unitPriceSnapshotCents ?? null;

    return {
      ...cartItem,
      item,
      unitPriceSnapshotCents: unitPriceCents,
      availableQty,
      isAvailable,
    };
  });
}
