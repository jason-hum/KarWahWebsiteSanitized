export interface CartItemSnapshot {
  qty: number;
  unitPriceSnapshotCents: number | null;
}

export interface CartSummary {
  distinctItems: number;
  totalQty: number;
  subtotalCents: number | null;
  partialSubtotalCents: number | null;
  pricingComplete: boolean;
}

export function estimateCartTotals(items: CartItemSnapshot[]): CartSummary {
  let totalQty = 0;
  let pricedSubtotal = 0;
  let pricedItemCount = 0;
  let hasMissingPrice = false;

  for (const item of items) {
    totalQty += item.qty;
    if (typeof item.unitPriceSnapshotCents === "number") {
      pricedSubtotal += item.qty * item.unitPriceSnapshotCents;
      pricedItemCount += 1;
    } else {
      hasMissingPrice = true;
    }
  }

  const partialSubtotalCents = pricedItemCount > 0 ? pricedSubtotal : null;
  const pricingComplete =
    items.length > 0 ? !hasMissingPrice && pricedItemCount === items.length : true;
  const subtotalCents = pricingComplete ? pricedSubtotal : null;

  return {
    distinctItems: items.length,
    totalQty,
    subtotalCents,
    partialSubtotalCents,
    pricingComplete,
  };
}
