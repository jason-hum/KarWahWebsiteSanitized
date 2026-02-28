import { computeInventoryHealthMetrics } from "../inventory-health";

describe("computeInventoryHealthMetrics", () => {
  const now = new Date("2024-01-01T00:00:00Z");

  it("applies shrinkage with prior strength", () => {
    const unitsSold90d = 100;
    const priorDailyRate = 0.1;
    const n = unitsSold90d;
    const k = 50;
    const sHat = unitsSold90d / 90;
    const expected = (n / (n + k)) * sHat + (k / (n + k)) * priorDailyRate;

    const result = computeInventoryHealthMetrics({
      onHandQty: 100,
      unitsSold30d: 20,
      unitsSold60d: 40,
      unitsSold90d,
      distinctOrders90d: 6,
      priorDailyRate,
      priorSource: "CATEGORY_MEDIAN",
      now,
    });

    expect(result.avgDailySales).toBeCloseTo(expected, 6);
    expect(result.avgDailySalesSource).toBe("SHRUNK_EMPIRICAL_90D");
  });

  it("labels cold start when signal is weak", () => {
    const result = computeInventoryHealthMetrics({
      onHandQty: 50,
      unitsSold30d: 0,
      unitsSold60d: 2,
      unitsSold90d: 10,
      distinctOrders90d: 2,
      priorDailyRate: 0.2,
      priorSource: "GLOBAL_MEDIAN",
      now,
    });

    expect(result.avgDailySalesSource).toBe("COLD_START_GLOBAL_PRIOR");
  });

  it("uses manual override when provided", () => {
    const result = computeInventoryHealthMetrics({
      onHandQty: 25,
      unitsSold30d: 1,
      unitsSold60d: 1,
      unitsSold90d: 1,
      distinctOrders90d: 1,
      priorDailyRate: 0.1,
      priorSource: "GLOBAL_MEDIAN",
      manualOverrideDailyRate: 0.5,
      now,
    });

    expect(result.avgDailySales).toBe(0.5);
    expect(result.avgDailySalesSource).toBe("MANUAL_OVERRIDE");
  });

  it("returns null daysRemaining when daily rate is tiny", () => {
    const result = computeInventoryHealthMetrics({
      onHandQty: 10,
      unitsSold30d: 0,
      unitsSold60d: 0,
      unitsSold90d: 0,
      distinctOrders90d: 0,
      priorDailyRate: 0,
      priorSource: "GLOBAL_FALLBACK",
      now,
    });

    expect(result.daysRemaining).toBeNull();
    expect(result.stockoutAt).toBeNull();
  });

  it("flags dead stock and slow movers", () => {
    const result = computeInventoryHealthMetrics({
      onHandQty: 100,
      unitsSold30d: 0,
      unitsSold60d: 0,
      unitsSold90d: 5,
      distinctOrders90d: 1,
      priorDailyRate: 0.1,
      priorSource: "GLOBAL_MEDIAN",
      manualOverrideDailyRate: 0.5,
      now,
    });

    expect(result.deadStockFlag).toBe(true);
    expect(result.slowMoverFlag).toBe(true);
  });
});
