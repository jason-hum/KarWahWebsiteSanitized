import { NextResponse } from "next/server";
import { OrderStatus, type Prisma } from "@prisma/client";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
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
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const limit = parseInt(searchParams.get("limit") ?? "50");
    const offset = parseInt(searchParams.get("offset") ?? "0");
    const customerId = auth.customerId;

    const where: Prisma.OrderWhereInput = {
      customerId,
    };

    if (status && status !== "all") {
      const normalizedStatus = status.toLowerCase();
      const statusMap: Record<string, OrderStatus> = {
        pending: OrderStatus.PENDING,
        confirmed: OrderStatus.CONFIRMED,
        fulfilled: OrderStatus.FULFILLED,
        canceled: OrderStatus.CANCELED,
      };
      const mappedStatus = statusMap[normalizedStatus];
      if (mappedStatus) {
        where.status = mappedStatus;
      }
    }

    const orders = await prisma.order.findMany({
      where,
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
              },
            },
          },
        },
        customer: {
          select: {
            name: true,
            netDays: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
      skip: offset,
    });

    return NextResponse.json({
      orders,
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}
