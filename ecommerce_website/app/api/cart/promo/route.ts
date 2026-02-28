import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { enrichCartItems } from "@/lib/cart/enrichCart";
import { TAX_RATE_BPS } from "@/lib/const";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";

async function getErrorMessages() {
  const headerList = await headers();
  const raw =
    headerList.get("x-locale") ??
    headerList.get("x-current-locale") ??
    headerList.get("accept-language");

  const locale = raw?.split(",")[0]?.split("-")[0] || "en";
  return getTranslations({ locale, namespace: "errors" });
}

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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function computeTotals(items: { qty: number; unitPriceSnapshotCents: number | null; item: any }[], promoDiscountCents = 0) {
  const subtotalCents = computeSubtotal(items);
  const taxableSubtotalCents = items.reduce((acc, it) => {
    const line = snapshotUnitCents(it) * (it.qty ?? 0);
    const taxStatus = it.item?.tax_status;
    if (taxStatus !== null && taxStatus !== undefined && String(taxStatus).trim() === "1") {
      return acc + line;
    }
    return acc;
  }, 0);
  const discountCents = Math.min(Math.max(promoDiscountCents, 0), subtotalCents);
  const discountedSubtotalCents = subtotalCents - discountCents;
  const taxableDiscountCents =
    subtotalCents > 0
      ? Math.min(taxableSubtotalCents, Math.round((taxableSubtotalCents / subtotalCents) * discountCents))
      : 0;
  const discountedTaxableSubtotalCents = Math.max(0, taxableSubtotalCents - taxableDiscountCents);
  const taxCents = Math.round((discountedTaxableSubtotalCents * TAX_RATE_BPS) / 10000);
  const totalCents = discountedSubtotalCents + taxCents;

  return {
    subtotalCents,
    discountCents,
    discountedSubtotalCents,
    taxCents,
    totalCents,
    totalAfterDiscount: totalCents,
  };
}

async function validateAndCalculatePromo(
  promoCode: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cartItems: any[],
  customerId: string,
  userId: string,
  priceGroupCode: string | null,
  hasPreviousOrders: boolean
) {
  const now = new Date();

  const promo = await prisma.promo.findUnique({
    where: { code: promoCode.toUpperCase() },
    include: { products: true },
  });

  if (!promo) {
    throw new Error("promo.invalid_code");
  }

  if (!promo.isActive) {
    throw new Error("promo.inactive");
  }

  if (promo.startsAt && promo.startsAt > now) {
    throw new Error("promo.not_started");
  }

  if (promo.endsAt && promo.endsAt < now) {
    throw new Error("promo.expired");
  }

  // Customer / account gating
  if (promo.customerId && promo.customerId !== customerId) {
    throw new Error("promo.not_eligible");
  }

  if (promo.allowedCustomerId && promo.allowedCustomerId !== customerId) {
    throw new Error("promo.not_eligible");
  }

  if (promo.allowedPriceGroupCode && promo.allowedPriceGroupCode !== priceGroupCode) {
    throw new Error("promo.not_eligible");
  }

  if (promo.firstOrderOnly && hasPreviousOrders) {
    throw new Error("promo.first_order_only");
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
    throw new Error("promo.max_redeemed");
  }

  if (promo.maxRedemptionsPerCustomer && userRedemptions >= promo.maxRedemptionsPerCustomer) {
    throw new Error("promo.max_per_customer_reached");
  }

  const cartSubtotalCents = computeSubtotal(cartItems);

  if (promo.minSubtotalCents && cartSubtotalCents < promo.minSubtotalCents) {
    throw new Error("promo.minimum_not_met");
  }

  type PromoProductEntry = { productId: string; fixedPriceCents?: number | null };
  const promoProducts = promo.products as PromoProductEntry[] | undefined;
  const targetedProductIds = promoProducts?.map((p) => p.productId) ?? [];
  const fixedPriceMap = new Map(
    promoProducts?.map((p) => [p.productId, p.fixedPriceCents ?? null]) ?? []
  );
  if (promo.type === "FIXED_PRICE" && targetedProductIds.length === 0) {
    throw new Error("promo.fixed_price_requires_products");
  }
  const eligibleItems = targetedProductIds.length
    ? cartItems.filter((it) => targetedProductIds.includes(it.item_number))
    : cartItems;

  if (targetedProductIds.length && !eligibleItems.length) {
    throw new Error("promo.no_matching_products");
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
        throw new Error("promo.fixed_price_missing");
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
    promoId: promo.id,
    promoCode: promo.code,
    discountCents: Math.min(discountCents, eligibleSubtotalCents),
  };
}

export async function POST(req: Request) {
  const auth = await getAuth();
  const tErrors = await getErrorMessages();
  if (!auth || auth.role !== "BUYER") {
    return NextResponse.json({ error: tErrors("unauthorized") }, { status: 401 });
  }

  if (!auth.customerId) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }
  const customerId = auth.customerId;

  const { promoCode } = await req.json();
  if (!promoCode || typeof promoCode !== "string") {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }

  try {
    const cart = await prisma.cart.findFirst({
      where: { userId: auth.id, customerId, status: "ACTIVE" },
      include: { items: { include: { item: true } }, customer: { select: { priceGroupCode: true } } },
    });

    if (!cart) {
      return NextResponse.json({ error: tErrors("cart_not_found") }, { status: 404 });
    }

    if (!cart.items.length) {
      return NextResponse.json({ error: tErrors("cart_empty") }, { status: 400 });
    }

    const hasPreviousOrders = (await prisma.order.count({ where: { userId: auth.id } })) > 0;

    const enrichedItems = await enrichCartItems(cart.items, customerId);

    // Validate promo and calculate discount
    const promoResult = await validateAndCalculatePromo(
      promoCode,
      enrichedItems,
      customerId,
      auth.id,
      cart.customer?.priceGroupCode ?? null,
      hasPreviousOrders
    );

    // Apply promo to cart
    await prisma.cart.update({
      where: { id: cart.id },
      data: {
        promoCode: promoResult.promoCode,
        promoDiscountCents: promoResult.discountCents,
      },
    });

    // Return updated cart data
    const updatedCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: { items: { include: { item: true } } },
    });

    const refreshedItems = await enrichCartItems(updatedCart?.items ?? [], customerId);
    const totals = computeTotals(refreshedItems, promoResult.discountCents);

    return NextResponse.json({
      cartId: cart.id,
      items: refreshedItems,
      totals,
      appliedPromo: promoResult.promoCode,
    });

  } catch (error) {
    const message = error instanceof Error ? error.message : "general";
    return NextResponse.json({ error: tErrors(message) }, { status: 400 });
  }
}

export async function DELETE() {
  const auth = await getAuth();
  const tErrors = await getErrorMessages();
  if (!auth || auth.role !== "BUYER") {
    return NextResponse.json({ error: tErrors("unauthorized") }, { status: 401 });
  }
  if (!auth.customerId) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }
  const customerId = auth.customerId;

  try {
    const cart = await prisma.cart.findFirst({
      where: { userId: auth.id, customerId, status: "ACTIVE" },
      include: { items: { include: { item: true } } },
    });

    if (!cart) {
      return NextResponse.json({ error: tErrors("cart_not_found") }, { status: 404 });
    }

    // Remove promo from cart
    await prisma.cart.update({
      where: { id: cart.id },
      data: {
        promoCode: null,
        promoDiscountCents: 0,
      },
    });

    // Return updated cart data
    const enrichedItems = await enrichCartItems(cart.items, customerId);
    const totals = computeTotals(enrichedItems, 0);

    return NextResponse.json({
      cartId: cart.id,
      items: enrichedItems,
      totals,
      appliedPromo: null,
    });

  } catch {
    return NextResponse.json({ error: tErrors("general") }, { status: 500 });
  }
}
