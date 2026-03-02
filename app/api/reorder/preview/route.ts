import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { getUnitPricesForCustomerProducts } from "@/lib/pricing/customer-pricing";
import type { ReorderLine, ReorderPreviewResponse } from "@/types/reorder";

const PreviewRequestSchema = z.object({
  orderId: z.string().min(1),
});

/**
 * POST /api/reorder/preview
 * 
 * Preview reordering an existing order.
 * Returns validation status for each line item with current pricing.
 * Does not mutate any data.
 * 
 * Security:
 * - User must own the order (Order.userId === session.userId)
 * - Order.customerId must match User.customerId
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
    const { orderId } = PreviewRequestSchema.parse(body);

    // 1. Fetch the order with security checks
    const order = await prisma.order.findUnique({
      where: {
        id: orderId,
        userId: auth.id, // Security: user must own order
        customerId, // Security: order must belong to user's customer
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
                desc_en: true,
                desc_fr: true,
                desc_zh: true,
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

    // 2. Extract product IDs for batch pricing
    const productIds = order.items.map((item) => item.productId);

    // 3. Fetch current prices for all products
    const currentPrices = await getUnitPricesForCustomerProducts(
      customerId,
      productIds
    );

    // 4. Build preview lines with validation
    const lines: ReorderLine[] = order.items.map((orderItem) => {
      const product = orderItem.product;
      const productId = orderItem.productId;
      const historicalUnitPrice = orderItem.unitPrice;
      const currentUnitPrice = currentPrices.get(productId) ?? null;

      const reasons: string[] = [];
      let status: ReorderLine["status"] = "unchanged";

      // Check if product exists
      if (!product) {
        status = "unavailable";
        reasons.push("product_deleted");
      } else {
        // POLICY DECISION: Inventory null or 0 = out of stock
        // Rationale: For B2B safety, we treat unknown inventory (null) as unavailable
        // rather than risk overselling. If null should mean "unlimited", change this check.
        const inventoryQty = product.inventory_qty;
        if (inventoryQty === null || inventoryQty === 0) {
          status = "unavailable";
          reasons.push("out_of_stock");
        }

        // Check if price changed
        if (currentUnitPrice !== null && currentUnitPrice !== historicalUnitPrice) {
          if (status !== "unavailable") {
            status = "changed";
          }
          reasons.push("price_changed");
        }

        // Check if UOM changed (optional, comparing if historical data exists)
        // Note: OrderItem doesn't store historical UOM in schema, so we use sku as proxy
        // If you want stricter UOM tracking, add uom_snap to OrderItem
      }

      // If product is deleted but we still have currentUnitPrice as null, ensure unavailable
      if (currentUnitPrice === null && product) {
        if (status !== "unavailable") {
          status = "unavailable";
          reasons.push("pricing_unavailable");
        }
      }

      return {
        productId,
        qty: orderItem.qty,
        status,
        reasons,
        historicalUnitPrice,
        currentUnitPrice,
        name: {
          en: product?.desc_en || orderItem.name_en,
          fr: product?.desc_fr || orderItem.name_fr,
          zh: product?.desc_zh || orderItem.name_zh,
        },
        currentUom: product?.selling_unit ?? null,
        historicalSkuLabel: orderItem.sku,
        inventoryQty: product?.inventory_qty ?? null,
      };
    });

    const response: ReorderPreviewResponse = {
      orderId,
      lines,
    };

    return NextResponse.json(response);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Error in reorder preview:", error);
    return NextResponse.json(
      { error: "Failed to preview reorder" },
      { status: 500 }
    );
  }
}
