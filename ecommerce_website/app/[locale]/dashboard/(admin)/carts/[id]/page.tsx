import CartDetail, { type CartDetailPayload } from "@/components/dashboard/CartDetail";
import { prisma } from "@/lib/prisma";
import { estimateCartTotals } from "@/lib/cart/summary";
import { notFound } from "next/navigation";

interface CartDetailPageProps {
  params: Promise<{
    locale: string;
    id: string;
  }>;
}

export default async function CartDetailPage({ params }: CartDetailPageProps) {
  const { id } = await params;
  const cart = await prisma.cart.findUnique({
    where: { id },
    include: {
      customer: {
        select: {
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
    notFound();
  }

  const summary = estimateCartTotals(
    cart.items.map((item) => ({
      qty: item.qty,
      unitPriceSnapshotCents: item.unitPriceSnapshotCents,
    }))
  );

  const payload: CartDetailPayload = {
    id: cart.id,
    status: cart.status,
    sessionId: cart.sessionId,
    createdAt: cart.createdAt.toISOString(),
    updatedAt: cart.updatedAt.toISOString(),
    promoCode: cart.promoCode,
    promoDiscountCents: cart.promoDiscountCents,
    order: cart.order
      ? {
          id: cart.order.id,
          status: cart.order.status,
        }
      : null,
    customer: {
      name: cart.customer.name,
      name1: cart.customer.name1,
      name2: cart.customer.name2,
      kw_customer_id: cart.customer.kw_customer_id,
      telephone: cart.customer.telephone,
      contactEmail: cart.customer.contactEmail,
      territory: cart.customer.territory,
      salesperson: cart.customer.salesperson,
    },
    user: {
      id: cart.user.id,
      name: cart.user.name,
      email: cart.user.email,
      role: cart.user.role,
    },
    items: cart.items.map((item) => ({
      id: item.id,
      itemNumber: item.item_number,
      qty: item.qty,
      unitPriceSnapshotCents: item.unitPriceSnapshotCents,
      itemDescriptionSnapshot: item.item_description_snap,
      uomSnapshot: item.uom_snap,
      product: {
        item_number: item.item.item_number,
        item_description: item.item.item_description,
        thumb_url: item.item.thumb_url,
        inventory_qty: item.item.inventory_qty,
      },
    })),
    summary,
  };

  return <CartDetail cart={payload} />;
}
