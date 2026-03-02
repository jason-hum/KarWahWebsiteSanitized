import { describe, it, expect } from "vitest";
import { estimateCartTotals } from "../summary";

describe("estimateCartTotals", () => {
  it("returns subtotal when every item has a price snapshot", () => {
    const result = estimateCartTotals([
      { qty: 2, unitPriceSnapshotCents: 1500 },
      { qty: 1, unitPriceSnapshotCents: 2000 },
    ]);

    expect(result.distinctItems).toBe(2);
    expect(result.totalQty).toBe(3);
    expect(result.subtotalCents).toBe(5000);
    expect(result.partialSubtotalCents).toBe(5000);
    expect(result.pricingComplete).toBe(true);
  });

  it("flags pricing incomplete when any item lacks a snapshot", () => {
    const result = estimateCartTotals([
      { qty: 1, unitPriceSnapshotCents: null },
      { qty: 3, unitPriceSnapshotCents: 1200 },
    ]);

    expect(result.distinctItems).toBe(2);
    expect(result.totalQty).toBe(4);
    expect(result.subtotalCents).toBeNull();
    expect(result.partialSubtotalCents).toBe(3600);
    expect(result.pricingComplete).toBe(false);
  });
});
