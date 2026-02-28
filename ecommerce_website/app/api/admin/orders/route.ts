import { NextResponse } from "next/server";
import { OrderStatus, type Prisma } from "@prisma/client";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const limit = parseInt(searchParams.get("limit") ?? "50");
    const offset = parseInt(searchParams.get("offset") ?? "0");

    const where: Prisma.OrderWhereInput = {};

    if (status && status !== "all") {
      const normalizedStatus = status.toUpperCase() as OrderStatus;
      if (Object.values(OrderStatus).includes(normalizedStatus)) {
        where.status = normalizedStatus;
      }
    }

    const [orders, total, stats] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          customer: {
            select: {
              name: true,
              kw_customer_id: true,
            },
          },
          user: {
            select: {
              name: true,
              email: true,
            },
          },
          items: {
            select: {
              id: true,
              qty: true,
              unitPrice: true,
              sku: true,
              name_en: true,
              product: {
                select: {
                  item_number: true,
                  desc_en: true,
                  brand_en: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: limit,
        skip: offset,
      }),
      prisma.order.count({ where }),
      // Get stats
      Promise.all([
        prisma.order.count({ where: { status: "PENDING" } }),
        prisma.order.count({ where: { status: "CONFIRMED" } }),
        prisma.order.count({
          where: {
            status: "PENDING",
            createdAt: {
              gte: new Date(new Date().setHours(0, 0, 0, 0)),
            },
          },
        }),
      ]),
    ]);

    const [pendingCount, confirmedCount, todayCount] = stats;

    return NextResponse.json({
      orders,
      total,
      limit,
      offset,
      stats: {
        pending: pendingCount,
        confirmed: confirmedCount,
        today: todayCount,
        fulfilled: await prisma.order.count({ where: { status: "FULFILLED" } }),
      },
    });
  } catch (error) {
    console.error("Error fetching admin orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}
