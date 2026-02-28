import { describe, expect, it, vi } from "vitest";

import {
  getAvailabilitySummary,
  getItemAvailabilityLabel,
  isItemLimited,
  isItemUnavailable,
} from "@/lib/cart/availability";

describe("cart availability helpers", () => {
  it("detects unavailable items", () => {
    expect(isItemUnavailable({ isAvailable: false })).toBe(true);
    expect(isItemUnavailable({ isAvailable: true })).toBe(false);
    expect(isItemUnavailable({})).toBe(false);
  });

  it("detects limited items only when availableQty is between 1 and qty-1", () => {
    expect(isItemLimited({ availableQty: 3, qty: 5 })).toBe(true);
    expect(isItemLimited({ availableQty: 0, qty: 5 })).toBe(false);
    expect(isItemLimited({ availableQty: 5, qty: 5 })).toBe(false);
    expect(isItemLimited({ availableQty: 7, qty: 5 })).toBe(false);
    expect(isItemLimited({ availableQty: 2 })).toBe(false);
    expect(isItemLimited({ qty: 2 })).toBe(false);
  });

  it("summarizes availability across mixed items", () => {
    const summary = getAvailabilitySummary([
      { isAvailable: false },
      { availableQty: 2, qty: 4 },
      { availableQty: 5, qty: 4 },
    ]);

    expect(summary).toEqual({
      hasUnavailable: true,
      hasLimited: true,
    });
  });

  it("returns null summary flags when nothing is limited or unavailable", () => {
    const summary = getAvailabilitySummary([
      { isAvailable: true, availableQty: 3, qty: 3 },
      { isAvailable: true, availableQty: 10, qty: 4 },
    ]);

    expect(summary).toEqual({
      hasUnavailable: false,
      hasLimited: false,
    });
  });

  it("builds labels using translation keys", () => {
    const t = vi.fn((key: string, values?: { count: number }) =>
      values ? `${key}:${values.count}` : key
    ) as unknown as (key: string, values?: { count: number }) => string;

    expect(getItemAvailabilityLabel({ isAvailable: false }, t as never)).toBe(
      "availability.itemUnavailable"
    );

    expect(
      getItemAvailabilityLabel({ availableQty: 2, qty: 5, isAvailable: true }, t as never)
    ).toBe("availability.itemLimited:2");

    expect(getItemAvailabilityLabel({ availableQty: 5, qty: 5 }, t as never)).toBeNull();
  });
});
