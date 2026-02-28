/**
 * Customer-aware pricing calculation
 * 
 * This is the SINGLE SOURCE OF TRUTH for customer pricing.
 * Used by reorder preview, reorder commit, and should be used by cart/checkout.
 * 
 * Pricing hierarchy (highest to lowest priority):
 * 1. OverridePrice (per customer-product, date-validated)
 * 2. Product.selling_price with adjustments:
 *    a) PriceGroup adjustments (percent_bp + abs_off_cents)
 *    b) Customer-specific adjustments (percent_bp + abs_off_cents) - layered after group
 * 
 * Final price is clamped to >= 0
 * 
 * IMPORTANT: Basis points (bp) are 1/100th of a percent:
 * - percent_bp of -200 = -2.00% (discount)
 * - percent_bp of 100 = +1.00% (markup)
 */

import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

/**
 * Computes the effective unit price in cents for a specific customer-product pair.
 * 
 * @param customerId - The customer's ID
 * @param productId - The product's item_number
 * @returns Price in cents (integer), or null if product doesn't exist
 */
export async function getUnitPriceCentsForCustomerProduct(
  customerId: string,
  productId: string
): Promise<number | null> {
  const now = new Date();

  // Fetch product, customer (with priceGroup), and override price in parallel
  const [product, customer, overridePrice] = await Promise.all([
    prisma.product.findUnique({
      where: { item_number: productId },
      select: { selling_price: true, item_number: true },
    }),
    prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        priceGroup: {
          select: {
            percent_bp: true,
            abs_off_cents: true,
          },
        },
      },
    }),
    prisma.overridePrice.findUnique({
      where: {
        customerId_productId: {
          customerId,
          productId,
        },
      },
      select: {
        set_price_cents: true,
        valid_from: true,
        valid_to: true,
      },
    }),
  ]);

  if (!product) {
    return null;
  }

  // 1. Check for valid override price
  if (overridePrice) {
    const validFrom = overridePrice.valid_from;
    const validTo = overridePrice.valid_to;

    const isValid =
      (!validFrom || validFrom <= now) &&
      (!validTo || validTo >= now);

    if (isValid) {
      return Math.max(0, overridePrice.set_price_cents);
    }
  }

  // 2. Start with base selling price (convert Decimal to cents)
  let priceCents = Math.round(Number(product.selling_price) * 100);

  // 3. Apply price group adjustments if customer has one
  if (customer?.priceGroup) {
    const { percent_bp, abs_off_cents } = customer.priceGroup;

    // Apply percentage adjustment (basis points: 100 bp = 1%)
    if (percent_bp != null) {
      // Negative bp means discount: -200 = -2%
      const adjustment = Math.round((priceCents * percent_bp) / 10000);
      priceCents += adjustment;
    }

    // Apply absolute adjustment
    if (abs_off_cents != null) {
      priceCents -= abs_off_cents;
    }
  }

  // 4. Apply customer-specific adjustments (layered after group)
  if (customer) {
    const { percent_bp, absolute_off_cents } = customer;

    // Apply percentage adjustment
    if (percent_bp != null) {
      const adjustment = Math.round((priceCents * percent_bp) / 10000);
      priceCents += adjustment;
    }

    // Apply absolute adjustment
    if (absolute_off_cents != null) {
      priceCents -= absolute_off_cents;
    }
  }

  // 5. Clamp to non-negative
  return Math.max(0, priceCents);
}

/**
 * Batch version: compute prices for multiple products for a single customer.
 * More efficient than calling getUnitPriceCentsForCustomerProduct in a loop.
 * 
 * @param customerId - The customer's ID
 * @param productIds - Array of product item_numbers
 * @returns Map of productId -> price in cents (or null if product doesn't exist)
 */
export async function getUnitPricesForCustomerProducts(
  customerId: string,
  productIds: string[]
): Promise<Map<string, number | null>> {
  if (productIds.length === 0) {
    return new Map();
  }

  const now = new Date();

  // Fetch all data in parallel
  const [products, customer, overridePrices] = await Promise.all([
    prisma.product.findMany({
      where: { item_number: { in: productIds } },
      select: { selling_price: true, item_number: true },
    }),
    prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        priceGroup: {
          select: {
            percent_bp: true,
            abs_off_cents: true,
          },
        },
      },
    }),
    prisma.overridePrice.findMany({
      where: {
        customerId,
        productId: { in: productIds },
      },
      select: {
        productId: true,
        set_price_cents: true,
        valid_from: true,
        valid_to: true,
      },
    }),
  ]);

  // Build override map
  const overrideMap = new Map<string, { price: number; validFrom: Date | null; validTo: Date | null }>();
  for (const override of overridePrices) {
    overrideMap.set(override.productId, {
      price: override.set_price_cents,
      validFrom: override.valid_from,
      validTo: override.valid_to,
    });
  }

  // Build product map
  const productMap = new Map<string, Prisma.Decimal>();
  for (const product of products) {
    productMap.set(product.item_number, product.selling_price);
  }

  // Compute prices for each product
  const result = new Map<string, number | null>();

  for (const productId of productIds) {
    const basePrice = productMap.get(productId);

    if (!basePrice) {
      result.set(productId, null);
      continue;
    }

    // Check override
    const override = overrideMap.get(productId);
    if (override) {
      const validFrom = override.validFrom;
      const validTo = override.validTo;

      const isValid =
        (!validFrom || validFrom <= now) &&
        (!validTo || validTo >= now);

      if (isValid) {
        result.set(productId, Math.max(0, override.price));
        continue;
      }
    }

    // Start with base selling price
    let priceCents = Math.round(Number(basePrice) * 100);

    // Apply price group adjustments
    if (customer?.priceGroup) {
      const { percent_bp, abs_off_cents } = customer.priceGroup;

      if (percent_bp != null) {
        const adjustment = Math.round((priceCents * percent_bp) / 10000);
        priceCents += adjustment;
      }

      if (abs_off_cents != null) {
        priceCents -= abs_off_cents;
      }
    }

    // Apply customer-specific adjustments
    if (customer) {
      const { percent_bp, absolute_off_cents } = customer;

      if (percent_bp != null) {
        const adjustment = Math.round((priceCents * percent_bp) / 10000);
        priceCents += adjustment;
      }

      if (absolute_off_cents != null) {
        priceCents -= absolute_off_cents;
      }
    }

    // Clamp to non-negative
    result.set(productId, Math.max(0, priceCents));
  }

  return result;
}

