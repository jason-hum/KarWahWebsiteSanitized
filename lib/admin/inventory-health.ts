import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const PRIOR_STRENGTH = 50;
const FALLBACK_GLOBAL_PRIOR = 0.05;
const MIN_DAILY_SALES = 0.0001;

const MANUAL_OVERRIDE_DAILY_RATES: Record<string, number> = {
  // "SKU123": 0.15,
};

type PriorSource = "CATEGORY_MEDIAN" | "GLOBAL_MEDIAN" | "GLOBAL_FALLBACK";

type SalesMetricsRow = {
  productId: string;
  unitsSold30d: number;
  unitsSold60d: number;
  unitsSold90d: number;
  distinctOrders90d: number;
  lastSoldAt: Date | null;
};

type TopCustomerRow = {
  productId: string;
  customerId: string;
  qty90d: number;
  lastOrderedAt: Date | null;
  ordersCount: number;
  customerName: string | null;
  customerName1: string | null;
  customerName2: string | null;
  kwCustomerId: number | null;
};

type TopCustomerEntry = {
  customerId: string;
  name: string | null;
  name1: string | null;
  name2: string | null;
  kwCustomerId: number | null;
  qty90d: number;
  share: number | null;
  lastOrderedAt: string | null;
  ordersCount: number;
};

export type InventoryHealthComputationInput = {
  onHandQty: number;
  unitsSold30d: number;
  unitsSold60d: number;
  unitsSold90d: number;
  distinctOrders90d: number;
  priorDailyRate: number;
  priorSource: PriorSource;
  manualOverrideDailyRate?: number;
  now: Date;
};

export type InventoryHealthComputationOutput = {
  avgDailySales: number;
  avgDailySalesSource: string;
  daysRemaining: number | null;
  stockoutAt: Date | null;
  deadStockFlag: boolean;
  slowMoverFlag: boolean;
};

export function computeInventoryHealthMetrics(
  input: InventoryHealthComputationInput
): InventoryHealthComputationOutput {
  const onHandQty = Math.max(input.onHandQty ?? 0, 0);
  const enoughSignal =
    input.unitsSold90d >= 20 || input.distinctOrders90d >= 5;

  let avgDailySales: number;
  let avgDailySalesSource: string;

  if (input.manualOverrideDailyRate !== undefined) {
    avgDailySales = input.manualOverrideDailyRate;
    avgDailySalesSource = "MANUAL_OVERRIDE";
  } else {
    const n = input.unitsSold90d;
    const sHat = n / 90;
    avgDailySales =
      (n / (n + PRIOR_STRENGTH)) * sHat +
      (PRIOR_STRENGTH / (n + PRIOR_STRENGTH)) * input.priorDailyRate;

    if (enoughSignal) {
      avgDailySalesSource = "SHRUNK_EMPIRICAL_90D";
    } else if (input.priorSource === "CATEGORY_MEDIAN") {
      avgDailySalesSource = "COLD_START_CATEGORY_PRIOR";
    } else if (input.priorSource === "GLOBAL_MEDIAN") {
      avgDailySalesSource = "COLD_START_GLOBAL_PRIOR";
    } else {
      avgDailySalesSource = "COLD_START_GLOBAL_FALLBACK";
    }
  }

  const daysRemaining =
    avgDailySales <= MIN_DAILY_SALES ? null : onHandQty / avgDailySales;
  const stockoutAt =
    daysRemaining === null
      ? null
      : new Date(input.now.getTime() + daysRemaining * MS_PER_DAY);

  const deadStockFlag = onHandQty > 0 && input.unitsSold60d === 0;
  const slowMoverFlag =
    onHandQty > 0 &&
    input.unitsSold90d > 0 &&
    daysRemaining !== null &&
    daysRemaining > 90;

  return {
    avgDailySales,
    avgDailySalesSource,
    daysRemaining,
    stockoutAt,
    deadStockFlag,
    slowMoverFlag,
  };
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

export async function recomputeInventoryHealthSnapshot({
  now = new Date(),
}: {
  now?: Date;
} = {}) {
  const since30 = new Date(now.getTime() - 30 * MS_PER_DAY);
  const since60 = new Date(now.getTime() - 60 * MS_PER_DAY);
  const since90 = new Date(now.getTime() - 90 * MS_PER_DAY);

  const products = await prisma.product.findMany({
    select: {
      item_number: true,
      category_num: true,
      inventory_qty: true,
    },
  });

  const salesRows = await prisma.$queryRaw<SalesMetricsRow[]>(Prisma.sql`
    SELECT
      oi."productId" as "productId",
      COALESCE(SUM(CASE WHEN o."createdAt" >= ${since30} THEN oi."qty" ELSE 0 END), 0)::int as "unitsSold30d",
      COALESCE(SUM(CASE WHEN o."createdAt" >= ${since60} THEN oi."qty" ELSE 0 END), 0)::int as "unitsSold60d",
      COALESCE(SUM(CASE WHEN o."createdAt" >= ${since90} THEN oi."qty" ELSE 0 END), 0)::int as "unitsSold90d",
      COUNT(DISTINCT o."id")::int as "distinctOrders90d",
      MAX(o."createdAt") as "lastSoldAt"
    FROM "OrderItem" oi
    JOIN "Order" o ON o."id" = oi."orderId"
    WHERE o."status" IN ('CONFIRMED', 'FULFILLED')
      AND o."createdAt" >= ${since90}
    GROUP BY oi."productId"
  `);

  const topCustomerRows = await prisma.$queryRaw<TopCustomerRow[]>(Prisma.sql`
    SELECT
      oi."productId" as "productId",
      o."customerId" as "customerId",
      COALESCE(SUM(oi."qty"), 0)::int as "qty90d",
      MAX(o."createdAt") as "lastOrderedAt",
      COUNT(DISTINCT o."id")::int as "ordersCount",
      c."name" as "customerName",
      c."name1" as "customerName1",
      c."name2" as "customerName2",
      c."kw_customer_id" as "kwCustomerId"
    FROM "OrderItem" oi
    JOIN "Order" o ON o."id" = oi."orderId"
    JOIN "Customer" c ON c."id" = o."customerId"
    WHERE o."status" IN ('CONFIRMED', 'FULFILLED')
      AND o."createdAt" >= ${since90}
    GROUP BY
      oi."productId",
      o."customerId",
      c."name",
      c."name1",
      c."name2",
      c."kw_customer_id"
  `);

  const metricsByProduct = new Map<string, SalesMetricsRow>();
  for (const row of salesRows) {
    metricsByProduct.set(row.productId, {
      productId: row.productId,
      unitsSold30d: row.unitsSold30d ?? 0,
      unitsSold60d: row.unitsSold60d ?? 0,
      unitsSold90d: row.unitsSold90d ?? 0,
      distinctOrders90d: row.distinctOrders90d ?? 0,
      lastSoldAt: row.lastSoldAt ?? null,
    });
  }

  const topCustomersByProduct = new Map<string, TopCustomerEntry[]>();
  const groupedCustomers = new Map<string, TopCustomerRow[]>();
  for (const row of topCustomerRows) {
    if (!groupedCustomers.has(row.productId)) {
      groupedCustomers.set(row.productId, []);
    }
    groupedCustomers.get(row.productId)?.push(row);
  }

  for (const [productId, rows] of groupedCustomers.entries()) {
    const totalQty = rows.reduce((sum, row) => sum + row.qty90d, 0);
    const topRows = [...rows]
      .sort((a, b) => b.qty90d - a.qty90d)
      .slice(0, 5)
      .map((row) => ({
        customerId: row.customerId,
        name: row.customerName,
        name1: row.customerName1,
        name2: row.customerName2,
        kwCustomerId: row.kwCustomerId,
        qty90d: row.qty90d,
        share: totalQty > 0 ? row.qty90d / totalQty : null,
        lastOrderedAt: row.lastOrderedAt ? row.lastOrderedAt.toISOString() : null,
        ordersCount: row.ordersCount,
      }));

    topCustomersByProduct.set(productId, topRows);
  }

  const categoryRates = new Map<string, number[]>();
  const globalRates: number[] = [];

  for (const product of products) {
    const metrics = metricsByProduct.get(product.item_number);
    if (!metrics || metrics.unitsSold90d <= 0) continue;

    const rate = metrics.unitsSold90d / 90;
    globalRates.push(rate);

    if (product.category_num) {
      if (!categoryRates.has(product.category_num)) {
        categoryRates.set(product.category_num, []);
      }
      categoryRates.get(product.category_num)?.push(rate);
    }
  }

  const categoryMedians = new Map<string, number>();
  for (const [category, rates] of categoryRates.entries()) {
    const medianRate = median(rates);
    if (medianRate !== null) {
      categoryMedians.set(category, medianRate);
    }
  }

  const globalMedian = median(globalRates);
  const globalPrior = globalMedian ?? FALLBACK_GLOBAL_PRIOR;
  const globalPriorSource: PriorSource = globalMedian
    ? "GLOBAL_MEDIAN"
    : "GLOBAL_FALLBACK";

  const generatedAt = now;

  const snapshotRows: Prisma.InventoryHealthSnapshotCreateManyInput[] = products.map(
    (product) => {
      const metrics = metricsByProduct.get(product.item_number) ?? {
        productId: product.item_number,
        unitsSold30d: 0,
        unitsSold60d: 0,
        unitsSold90d: 0,
        distinctOrders90d: 0,
        lastSoldAt: null,
      };

      const manualOverride = MANUAL_OVERRIDE_DAILY_RATES[product.item_number];

      let priorDailyRate = globalPrior;
      let priorSource: PriorSource = globalPriorSource;

      if (product.category_num && categoryMedians.has(product.category_num)) {
        priorDailyRate = categoryMedians.get(product.category_num) ?? globalPrior;
        priorSource = "CATEGORY_MEDIAN";
      }

      const onHandQty = Math.max(product.inventory_qty ?? 0, 0);

      const computed = computeInventoryHealthMetrics({
        onHandQty,
        unitsSold30d: metrics.unitsSold30d,
        unitsSold60d: metrics.unitsSold60d,
        unitsSold90d: metrics.unitsSold90d,
        distinctOrders90d: metrics.distinctOrders90d,
        priorDailyRate,
        priorSource,
        manualOverrideDailyRate: manualOverride,
        now,
      });

      return {
        productId: product.item_number,
        onHandQty,
        avgDailySales: computed.avgDailySales,
        avgDailySalesSource: computed.avgDailySalesSource,
        daysRemaining: computed.daysRemaining,
        stockoutAt: computed.stockoutAt,
        unitsSold30d: metrics.unitsSold30d,
        unitsSold60d: metrics.unitsSold60d,
        unitsSold90d: metrics.unitsSold90d,
        lastSoldAt: metrics.lastSoldAt,
        deadStockFlag: computed.deadStockFlag,
        slowMoverFlag: computed.slowMoverFlag,
        topCustomers90dJson: topCustomersByProduct.get(product.item_number) ?? [],
        generatedAt,
      };
    }
  );

  if (snapshotRows.length === 0) {
    await prisma.inventoryHealthSnapshot.deleteMany();
    return { generatedAt, total: 0 };
  }

  await prisma.$transaction([
    prisma.inventoryHealthSnapshot.deleteMany(),
    prisma.inventoryHealthSnapshot.createMany({ data: snapshotRows }),
  ]);

  return {
    generatedAt,
    total: snapshotRows.length,
  };
}
