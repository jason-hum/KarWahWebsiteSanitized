import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { estimateCartTotals } from "@/lib/cart/summary";
import { normalizeProductMedia } from "@/lib/products";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ cartId: string }> }
) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { cartId } = await params;

  try {
    const cart = await prisma.cart.findUnique({
      where: { id: cartId },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            name1: true,
            name2: true,
            kw_customer_id: true,
            telephone: true,
            contactEmail: true,
            territory: true,
            salesperson: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        order: {
          select: {
            id: true,
            status: true,
          },
        },
        items: {
          select: {
            id: true,
            item_number: true,
            qty: true,
            unitPriceSnapshotCents: true,
            item_description_snap: true,
            uom_snap: true,
            item: {
              select: {
                item_number: true,
                item_description: true,
                thumb_url: true,
                inventory_qty: true,
              },
            },
          },
        },
      },
    });

    if (!cart) {
      return NextResponse.json({ error: "Cart not found" }, { status: 404 });
    }

    const summary = estimateCartTotals(
      cart.items.map((item) => ({
        qty: item.qty,
        unitPriceSnapshotCents: item.unitPriceSnapshotCents,
      }))
    );

    return NextResponse.json({
      cart: {
        id: cart.id,
        status: cart.status,
        sessionId: cart.sessionId,
        createdAt: cart.createdAt.toISOString(),
        updatedAt: cart.updatedAt.toISOString(),
        promoCode: cart.promoCode,
        promoDiscountCents: cart.promoDiscountCents,
        order: cart.order
          ? { id: cart.order.id, status: cart.order.status }
          : null,
        customer: cart.customer,
        user: cart.user,
        items: cart.items.map((item) => {
          const product = item.item ? normalizeProductMedia(item.item) : null;
          return {
            id: item.id,
            itemNumber: item.item_number,
            qty: item.qty,
            unitPriceSnapshotCents: item.unitPriceSnapshotCents,
            itemDescriptionSnapshot: item.item_description_snap,
            uomSnapshot: item.uom_snap,
            product: {
              item_number: product?.item_number ?? item.item_number,
              item_description: product?.item_description ?? null,
              thumb_url: product?.thumb_url ?? null,
              inventory_qty: product?.inventory_qty ?? null,
            },
          };
        }),
        summary,
      },
    });
  } catch (error) {
    console.error("Error fetching cart detail:", error);
    return NextResponse.json(
      { error: "Failed to fetch cart" },
      { status: 500 }
    );
  }
}
