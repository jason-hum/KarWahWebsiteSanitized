import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { enrichCartItems } from "@/lib/cart/enrichCart";
import { TAX_RATE_BPS } from "@/lib/const";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { revalidateCartPromo } from "@/lib/cart/promo-revalidation";

async function getErrorMessages() {
  const headerList = await headers();
  const raw =
    headerList.get("x-locale") ??
    headerList.get("x-current-locale") ??
    headerList.get("accept-language");

  const locale = raw?.split(",")[0]?.split("-")[0] || "en";
  return getTranslations({ locale, namespace: "errors" });
}

type UnitSelection = "selling" | "alt";

const ADD_TO_CART_GENERIC_ERROR = "Error adding to cart";

class InventoryLimitError extends Error {
  constructor() {
    super("Inventory limit exceeded");
    this.name = "InventoryLimitError";
  }
}

function parseDecimal(value?: number | string | Prisma.Decimal | null) {
  if (value == null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toCents(value?: number | string | Prisma.Decimal | null) {
  const parsed = parseDecimal(value);
  if (parsed == null) return null;
  return Math.round(parsed * 100);
}

function getAltPriceCentsFromProduct(product: {
  alt_selling_price?: number | string | Prisma.Decimal | null;
  alt_factor?: number | string | Prisma.Decimal | null;
  selling_price?: number | string | Prisma.Decimal | null;
}) {
  if (product.alt_selling_price != null) {
    return toCents(product.alt_selling_price);
  }

  const basePrice = toCents(product.selling_price);
  const factor = parseDecimal(product.alt_factor);
  if (factor != null && basePrice != null) {
    return Math.max(0, Math.round(basePrice * factor));
  }

  return null;
}

export async function GET() {
  const auth = await getAuth();
  const tErrors = await getErrorMessages();
  if (!auth || auth.role !== "BUYER") {
    return NextResponse.json({ error: tErrors("unauthorized") }, { status: 401 });
  }

  if (!auth.customerId) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }
  const customerId = auth.customerId;

  const cart = await prisma.cart.findFirst({
    where: { userId: auth.id, customerId, status: "ACTIVE" },
    include: { items: { include: { item: true } } },
  });
  if (!cart) return NextResponse.json({
    items: [],
    totals: { subtotalCents: 0, discountCents: 0, discountedSubtotalCents: 0, taxCents: 0, totalCents: 0, totalAfterDiscount: 0 },
    appliedPromo: null
  });

  const enrichedItems = await enrichCartItems(cart.items, customerId);
  const totals = computeTotals(enrichedItems, cart.promoDiscountCents || 0);

  return NextResponse.json({
    cartId: cart.id,
    items: enrichedItems,
    totals,
    appliedPromo: cart.promoCode,
  });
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
  const sessionId =
    req.headers.get("cookie")?.match(/session=([^;]+)/)?.[1] ??
    "cart-session";
  const { item_number, qty, unitSelection: rawUnitSelection } = await req.json();
  const unitSelection: UnitSelection = rawUnitSelection === "alt" ? "alt" : "selling";
  if (!Number.isInteger(qty) || qty === 0) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }

  const prefetchedProduct = await prisma.product.findUnique({
    where: { item_number },
    select: {
      selling_unit: true,
      selling_price: true,
      alt_selling_unit: true,
      alt_selling_price: true,
      alt_factor: true,
      inventory_qty: true,
    },
  });

  if (!prefetchedProduct) {
    return NextResponse.json({ error: tErrors("general") }, { status: 404 });
  }

  const altPriceCents = getAltPriceCentsFromProduct(prefetchedProduct);
  const wantsAlt =
    unitSelection === "alt" &&
    !!prefetchedProduct.alt_selling_unit &&
    altPriceCents != null;
  const snapshotCents = wantsAlt ? altPriceCents : null;
  const resolvedUom =
    (wantsAlt && prefetchedProduct.alt_selling_unit) ||
    prefetchedProduct.selling_unit ||
    prefetchedProduct.alt_selling_unit ||
    item_number;
  const inventoryLimit = prefetchedProduct.inventory_qty;

  try {
    const out = await prisma.$transaction(async (tx) => {
      let cart = await tx.cart.findFirst({
        where: { userId: auth.id, customerId, status: "ACTIVE" },
        select: { id: true, expiresAt: true, promoCode: true },
      });

      if (cart?.expiresAt && cart.expiresAt < new Date()) {
        await tx.cart.update({ where: { id: cart.id }, data: { status: "ABANDONED", abandonedAt: new Date() } });
        cart = null;
      }

      if (!cart) {
        cart = await tx.cart.create({
          data: {
            userId: auth.id,
            customerId,
            sessionId,
            status: "ACTIVE",
            expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
          },
          select: { id: true, expiresAt: true, promoCode: true },
        });
      }

      if (inventoryLimit != null) {
        const existing = await tx.cartItem.findUnique({
          where: { cartId_item_number: { cartId: cart.id, item_number } },
          select: { qty: true },
        });
        const currentQty = existing?.qty ?? 0;
        if (currentQty + qty > inventoryLimit) {
          throw new InventoryLimitError();
        }
      }

      const item = await tx.cartItem.upsert({
        where: { cartId_item_number: { cartId: cart.id, item_number } },
        update: {
          qty: { increment: qty },
          uom_snap: resolvedUom,
          unitPriceSnapshotCents: snapshotCents,
        },
        create: {
          cartId: cart.id,
          item_number,
          qty,
          uom_snap: resolvedUom,
          unitPriceSnapshotCents: snapshotCents,
        },
        select: { id: true, qty: true },
      });

      if (item.qty <= 0) await tx.cartItem.delete({ where: { id: item.id } });

      return { ok: true, cartId: cart.id, promoCode: cart.promoCode };
    });

    // Revalidate promo if one is applied
    if (out.promoCode) {
      const refreshed = await prisma.cart.findUnique({
        where: { id: out.cartId },
        include: { items: { include: { item: true } }, customer: { select: { priceGroupCode: true } } },
      });

      if (refreshed && refreshed.items.length > 0) {
        const enrichedItems = await enrichCartItems(refreshed.items, customerId);
        const hasPreviousOrders = (await prisma.order.count({ where: { userId: auth.id } })) > 0;

        const revalidationResult = await revalidateCartPromo(
          out.promoCode,
          enrichedItems,
          customerId,
          auth.id,
          refreshed.customer?.priceGroupCode ?? null,
          hasPreviousOrders
        );

        if (revalidationResult === null) {
          // Promo is no longer valid, remove it
          await prisma.cart.update({
            where: { id: out.cartId },
            data: {
              promoCode: null,
              promoDiscountCents: 0,
            },
          });
        } else if (revalidationResult.discountCents !== refreshed.promoDiscountCents) {
          // Discount amount changed, update it
          await prisma.cart.update({
            where: { id: out.cartId },
            data: {
              promoDiscountCents: revalidationResult.discountCents,
            },
          });
        }
      }
    }

    return NextResponse.json({ ok: out.ok, cartId: out.cartId });
  } catch (error) {
    if (error instanceof InventoryLimitError) {
      return NextResponse.json({ error: ADD_TO_CART_GENERIC_ERROR }, { status: 400 });
    }

    throw error;
  }
}

export async function PATCH(req: Request) {
  const auth = await getAuth();
  const tErrors = await getErrorMessages();
  if (!auth || auth.role !== "BUYER") {
    return NextResponse.json({ error: tErrors("unauthorized") }, { status: 401 });
  }

  if (!auth.customerId) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }
  const customerId = auth.customerId;

  const { itemId, qty } = await req.json();
  if (!itemId || !Number.isInteger(qty)) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }

  const cart = await prisma.cart.findFirst({
    where: { userId: auth.id, customerId, status: "ACTIVE" },
    include: { items: { include: { item: true } }, customer: { select: { priceGroupCode: true } } },
  });
  if (!cart) return NextResponse.json({ error: tErrors("general") }, { status: 404 });

  const target = cart.items.find((it) => it.id === itemId);
  if (!target) return NextResponse.json({ error: tErrors("general") }, { status: 404 });

  await prisma.$transaction(async (tx) => {
    if (qty <= 0) {
      await tx.cartItem.delete({ where: { id: itemId } });
      return;
    }

    await tx.cartItem.update({
      where: { id: itemId },
      data: { qty },
    });
  });

  const refreshed = await prisma.cart.findUnique({
    where: { id: cart.id },
    include: { items: { include: { item: true } }, customer: { select: { priceGroupCode: true } } },
  });

  const enrichedItems = await enrichCartItems(refreshed?.items ?? [], customerId);
  
  // Revalidate promo if one is applied
  let finalPromoDiscountCents = refreshed?.promoDiscountCents || 0;
  let finalPromoCode = refreshed?.promoCode;
  
  if (refreshed?.promoCode && enrichedItems.length > 0) {
    const hasPreviousOrders = (await prisma.order.count({ where: { userId: auth.id } })) > 0;
    
    const revalidationResult = await revalidateCartPromo(
      refreshed.promoCode,
      enrichedItems,
      customerId,
      auth.id,
      refreshed.customer?.priceGroupCode ?? null,
      hasPreviousOrders
    );
    
    if (revalidationResult === null) {
      // Promo is no longer valid, remove it
      await prisma.cart.update({
        where: { id: cart.id },
        data: {
          promoCode: null,
          promoDiscountCents: 0,
        },
      });
      finalPromoDiscountCents = 0;
      finalPromoCode = null;
    } else if (revalidationResult.discountCents !== finalPromoDiscountCents) {
      // Discount amount changed, update it
      await prisma.cart.update({
        where: { id: cart.id },
        data: {
          promoDiscountCents: revalidationResult.discountCents,
        },
      });
      finalPromoDiscountCents = revalidationResult.discountCents;
    }
  }

  const totals = computeTotals(enrichedItems, finalPromoDiscountCents);

  return NextResponse.json({
    cartId: cart.id,
    items: enrichedItems,
    totals,
    appliedPromo: finalPromoCode,
  });
}

export async function DELETE(req: Request) {
  const auth = await getAuth();
  const tErrors = await getErrorMessages();
  if (!auth || auth.role !== "BUYER") {
    return NextResponse.json({ error: tErrors("unauthorized") }, { status: 401 });
  }

  if (!auth.customerId) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }
  const customerId = auth.customerId;

  const { itemId } = await req.json();
  if (!itemId) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }

  const cart = await prisma.cart.findFirst({
    where: { userId: auth.id, customerId, status: "ACTIVE" },
    select: { id: true },
  });
  if (!cart) return NextResponse.json({ error: tErrors("general") }, { status: 404 });

  await prisma.cartItem.deleteMany({
    where: { id: itemId, cartId: cart.id },
  });

  const refreshed = await prisma.cart.findUnique({
    where: { id: cart.id },
    include: { items: { include: { item: true } }, customer: { select: { priceGroupCode: true } } },
  });
  const enrichedItems = await enrichCartItems(refreshed?.items ?? [], customerId);
  
  // Revalidate promo if one is applied
  let finalPromoDiscountCents = refreshed?.promoDiscountCents || 0;
  let finalPromoCode = refreshed?.promoCode;
  
  if (refreshed?.promoCode && enrichedItems.length > 0) {
    const hasPreviousOrders = (await prisma.order.count({ where: { userId: auth.id } })) > 0;
    
    const revalidationResult = await revalidateCartPromo(
      refreshed.promoCode,
      enrichedItems,
      customerId,
      auth.id,
      refreshed.customer?.priceGroupCode ?? null,
      hasPreviousOrders
    );
    
    if (revalidationResult === null) {
      // Promo is no longer valid, remove it
      await prisma.cart.update({
        where: { id: cart.id },
        data: {
          promoCode: null,
          promoDiscountCents: 0,
        },
      });
      finalPromoDiscountCents = 0;
      finalPromoCode = null;
    } else if (revalidationResult.discountCents !== finalPromoDiscountCents) {
      // Discount amount changed, update it
      await prisma.cart.update({
        where: { id: cart.id },
        data: {
          promoDiscountCents: revalidationResult.discountCents,
        },
      });
      finalPromoDiscountCents = revalidationResult.discountCents;
    }
  }
  
  const totals = computeTotals(enrichedItems, finalPromoDiscountCents);

  return NextResponse.json({
    cartId: cart.id,
    items: enrichedItems,
    totals,
    appliedPromo: finalPromoCode,
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function computeTotals(items: { qty: number; unitPriceSnapshotCents: number | null; item: any }[], promoDiscountCents = 0) {
  const totals = items.reduce(
    (acc, it) => {
      const rawPrice =
        it.unitPriceSnapshotCents ??
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (it.item ? Number((it.item as any).selling_price ?? (it.item as any).base_price ?? 0) * 100 : 0);
      const line = Math.round(rawPrice) * (it.qty ?? 0);
      acc.subtotalCents += line;
      const taxStatus = it.item?.tax_status;
      if (taxStatus !== null && taxStatus !== undefined && String(taxStatus).trim() === "1") {
        acc.taxableSubtotalCents += line;
      }
      return acc;
    },
    { subtotalCents: 0, taxableSubtotalCents: 0 }
  );

  const subtotalCents = totals.subtotalCents;
  const taxableSubtotalCents = totals.taxableSubtotalCents;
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
