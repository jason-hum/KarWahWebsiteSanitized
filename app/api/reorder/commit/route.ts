import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { getUnitPricesForCustomerProducts } from "@/lib/pricing/customer-pricing";
import type { ReorderCommitResponse } from "@/types/reorder";

const CommitRequestSchema = z.object({
  orderId: z.string().min(1),
  acceptedProductIds: z.array(z.string()),
  mode: z.enum(["merge", "replace"]).optional().default("merge"),
});

/**
 * POST /api/reorder/commit
 * 
 * Commits a reorder by adding accepted items to the user's cart.
 * 
 * Behavior:
 * - Re-validates all items server-side (never trust client preview)
 * - Filters to only accepted products with status != "unavailable"
 * - Finds or creates user's active cart
 * - If mode="replace", clears existing cart items first
 * - Merges items: upserts CartItem by (cartId, item_number), incrementing qty if exists
 * - Populates snapshot fields with current pricing
 * 
 * Security:
 * - User must own the order
 * - Order must belong to user's customer
 * - All validation is server-side
 */
export async function POST(req: Request) {
  const auth = await getAuth();

  if (!auth || auth.role !== "BUYER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!auth.customerId) {
    return NextResponse.json(
      { error: "Customer not associated with user" },
      { status: 400 }
    );
  }
  const customerId = auth.customerId;

  try {
    const body = await req.json();
    const { orderId, acceptedProductIds, mode } = CommitRequestSchema.parse(body);

    // 1. Fetch order with security checks (same as preview)
    const order = await prisma.order.findUnique({
      where: {
        id: orderId,
        userId: auth.id,
        customerId,
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                item_number: true,
                inventory_qty: true,
                selling_unit: true,
                stocking_unit: true,
                item_description: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Order not found or access denied" },
        { status: 404 }
      );
    }

    // 2. Filter items to only those accepted
    const acceptedItems = order.items.filter((item) =>
      acceptedProductIds.includes(item.productId)
    );

    if (acceptedItems.length === 0) {
      return NextResponse.json(
        { error: "No valid items to add to cart" },
        { status: 400 }
      );
    }

    // 3. Re-validate: fetch current prices and check availability
    const productIds = acceptedItems.map((item) => item.productId);
    const currentPrices = await getUnitPricesForCustomerProducts(
      customerId,
      productIds
    );

    // Build list of valid items to add
    interface ValidItem {
      productId: string;
      qty: number;
      unitPriceCents: number;
      description: string;
      uom: string | null;
    }

    const validItems: ValidItem[] = [];
    const skipped: Array<{ productId: string; reason: string }> = [];

    for (const item of acceptedItems) {
      const product = item.product;
      const productId = item.productId;
      const currentUnitPrice = currentPrices.get(productId);

      // Skip if product deleted
      if (!product) {
        skipped.push({ productId, reason: "product_deleted" });
        continue;
      }

      // POLICY DECISION: Skip if out of stock (inventory null or 0)
      // Must match preview logic - treating null as unavailable for B2B safety
      if (product.inventory_qty === null || product.inventory_qty === 0) {
        skipped.push({ productId, reason: "out_of_stock" });
        continue;
      }

      // Skip if price unavailable
      if (currentUnitPrice == null) {
        skipped.push({ productId, reason: "pricing_unavailable" });
        continue;
      }

      // Valid item
      validItems.push({
        productId,
        qty: item.qty,
        unitPriceCents: currentUnitPrice,
        description: product.item_description,
        uom: product.selling_unit ?? product.stocking_unit ?? null,
      });
    }

    if (validItems.length === 0) {
      return NextResponse.json(
        {
          error: "All items are unavailable",
          skipped,
        },
        { status: 400 }
      );
    }

    // 4. Perform cart operations in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Find or create active cart
      let cart = await tx.cart.findFirst({
        where: {
          userId: auth.id,
          customerId,
          status: "ACTIVE",
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      // Check if cart is expired
      if (cart?.expiresAt && cart.expiresAt < new Date()) {
        await tx.cart.update({
          where: { id: cart.id },
          data: { status: "ABANDONED", abandonedAt: new Date() },
        });
        cart = null;
      }

      // Create new cart if needed
      if (!cart) {
        // Get session ID from request (simplified - in production, get from cookie)
        const sessionId = req.headers.get("cookie")?.match(/session=([^;]+)/)?.[1] ?? "reorder-session";

        cart = await tx.cart.create({
          data: {
            userId: auth.id,
            customerId,
            sessionId,
            status: "ACTIVE",
            currency: "CAD",
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
          },
        });
      }

      // If mode is "replace", delete existing items
      if (mode === "replace") {
        await tx.cartItem.deleteMany({
          where: { cartId: cart.id },
        });
      }

      // Upsert each valid item
      // MERGE SEMANTICS: CartItem unique constraint is (cartId, item_number)
      // If item exists, we increment qty; else create new
      // Snapshots are updated to current values (for UX only - not authoritative)
      let addedCount = 0;
      for (const item of validItems) {
        await tx.cartItem.upsert({
          where: {
            cartId_item_number: {
              cartId: cart.id,
              item_number: item.productId,
            },
          },
          update: {
            // Merge: increment quantity
            qty: { increment: item.qty },
            // Update snapshot with current values (non-authoritative; recalculated at checkout)
            unitPriceSnapshotCents: item.unitPriceCents,
            item_description_snap: item.description,
            uom_snap: item.uom,
          },
          create: {
            cartId: cart.id,
            item_number: item.productId,
            qty: item.qty,
            unitPriceSnapshotCents: item.unitPriceCents,
            item_description_snap: item.description,
            uom_snap: item.uom,
          },
        });
        addedCount++;
      }

      return {
        cartId: cart.id,
        addedCount,
      };
    });

    const response: ReorderCommitResponse = {
      cartId: result.cartId,
      addedCount: result.addedCount,
      skipped,
    };

    return NextResponse.json(response);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Error in reorder commit:", error);
    return NextResponse.json(
      { error: "Failed to commit reorder" },
      { status: 500 }
    );
  }
}
