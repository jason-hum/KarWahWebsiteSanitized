import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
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

    // Build where clause based on invoice status
    const where: Prisma.OrderWhereInput = {};
    
    if (status === "paid") {
      where.status = "FULFILLED";
    } else if (status === "unpaid") {
      where.status = { in: ["PENDING", "CONFIRMED"] };
    } else if (status === "overdue") {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      where.status = { in: ["PENDING", "CONFIRMED"] };
      where.createdAt = { lt: thirtyDaysAgo };
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          customer: {
            select: {
              name: true,
              kw_customer_id: true,
              netDays: true,
            },
          },
          items: {
            select: {
              id: true,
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
    ]);

    // Transform orders into invoice format
    const invoices = orders.map((order) => {
      const dueDate = new Date(order.createdAt);
      const netDays = order.customer?.netDays || 30;
      dueDate.setDate(dueDate.getDate() + netDays);

      const isPaid = order.status === "FULFILLED";
      const isOverdue = !isPaid && new Date() > dueDate;

      return {
        id: order.id,
        invoiceNumber: `INV-${order.id.slice(0, 8).toUpperCase()}`,
        orderIds: [order.id],
        createdAt: order.createdAt,
        dueDate: dueDate.toISOString(),
        subtotal: order.subtotal,
        tax: order.tax,
        discount: order.discount,
        total: order.total,
        amountPaid: isPaid ? order.total : 0,
        amountDue: isPaid ? 0 : order.total,
        status: isPaid ? "PAID" : isOverdue ? "OVERDUE" : "UNPAID",
        paymentMethod: order.paymentMethod,
        currency: order.currency,
        itemCount: order.items.length,
        customer: order.customer,
      };
    });

    // Calculate stats
    const [pendingOrders, overdueOrders] = await Promise.all([
      prisma.order.count({ where: { status: { in: ["PENDING", "CONFIRMED"] } } }),
      prisma.order.count({
        where: {
          status: { in: ["PENDING", "CONFIRMED"] },
          createdAt: {
            lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
        },
      }),
    ]);

    // Calculate financial stats
    const unpaidOrders = await prisma.order.findMany({
      where: { status: { in: ["PENDING", "CONFIRMED"] } },
      select: { total: true, createdAt: true },
    });

    const outstanding = unpaidOrders.reduce((sum, o) => sum + o.total, 0);
    const overdueAmount = unpaidOrders
      .filter((o) => {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        return o.createdAt < thirtyDaysAgo;
      })
      .reduce((sum, o) => sum + o.total, 0);

    const stats = {
      outstanding,
      overdue: overdueAmount,
      unpaidCount: pendingOrders,
      overdueCount: overdueOrders,
    };

    return NextResponse.json({
      invoices,
      stats,
      total,
      limit,
      offset,
    });
  } catch (error) {
    console.error("Error fetching admin invoices:", error);
    return NextResponse.json(
      { error: "Failed to fetch invoices" },
      { status: 500 }
    );
  }
}
