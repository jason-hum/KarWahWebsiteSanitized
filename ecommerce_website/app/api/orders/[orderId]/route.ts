import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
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

  try {
    const { orderId } = await params;
    const customerId = auth.customerId;

    const order = await prisma.order.findUnique({
      where: {
        id: orderId,
        customerId,
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                item_number: true,
                desc_en: true,
                desc_fr: true,
                desc_zh: true,
                brand_en: true,
                brand_fr: true,
                brand_zh: true,
                selling_price: true,
                alt_selling_price: true,
                alt_factor: true,
              },
            },
          },
        },
        customer: {
          select: {
            name: true,
            address: true,
          },
        },
        promoRedemptions: {
          include: {
            promo: {
              select: {
                code: true,
                type: true,
                value: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error) {
    console.error("Error fetching order:", error);
    return NextResponse.json(
      { error: "Failed to fetch order" },
      { status: 500 }
    );
  }
}
