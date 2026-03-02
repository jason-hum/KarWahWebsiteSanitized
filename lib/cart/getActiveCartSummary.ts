"use server";
import "server-only";

import { prisma } from "@/lib/prisma";
import type { CartSummary } from "@/lib/cart/types";

type CartContext = {
  userId: string;
  customerId: string;
};

export async function getActiveCartSummary(context: CartContext): Promise<CartSummary> {
  const cart = await prisma.cart.findFirst({
    where: {
      userId: context.userId,
      customerId: context.customerId,
      status: "ACTIVE",
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    select: {
      _count: {
        select: { items: true },
      },
    },
  });

  return { lineItemCount: cart?._count.items ?? 0 };
}

