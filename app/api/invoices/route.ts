import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";

/**
 * Invoices API - Groups orders by billing period and adds payment tracking
 * For now, we'll treat each order as a separate invoice, but this can be
 * extended to group multiple orders into periodic invoices
 */

export async function GET(req: Request) {
  const auth = await getAuth();

  if (!auth || auth.role !== "BUYER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status"); // paid, unpaid, overdue
    const limit = parseInt(searchParams.get("limit") ?? "50");
    const offset = parseInt(searchParams.get("offset") ?? "0");

    // Fetch orders for the user - treating each order as an invoice
    const where: Prisma.OrderWhereInput = {
      userId: auth.id,
    };

    // Map payment status to order status
    // For now: FULFILLED = paid, others = unpaid
    if (status === "paid") {
      where.status = "FULFILLED";
    } else if (status === "unpaid") {
      where.status = { in: ["PENDING", "CONFIRMED"] };
    } else if (status === "overdue") {
      // Orders older than 30 days and not fulfilled
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      where.status = { in: ["PENDING", "CONFIRMED"] };
      where.createdAt = { lt: thirtyDaysAgo };
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          items: {
            select: {
              id: true,
              qty: true,
              unitPrice: true,
            },
          },
          customer: {
            select: {
              name: true,
              netDays: true,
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

    // Calculate summary statistics
    const summary = {
      totalBalance: invoices
        .filter((inv) => inv.status !== "PAID")
        .reduce((sum, inv) => sum + inv.amountDue, 0),
      overdueBalance: invoices
        .filter((inv) => inv.status === "OVERDUE")
        .reduce((sum, inv) => sum + inv.amountDue, 0),
      unpaidCount: invoices.filter((inv) => inv.status === "UNPAID").length,
      overdueCount: invoices.filter((inv) => inv.status === "OVERDUE").length,
    };

    return NextResponse.json({
      invoices,
      summary,
      total,
      limit,
      offset,
    });
  } catch (error) {
    console.error("Error fetching invoices:", error);
    return NextResponse.json(
      { error: "Failed to fetch invoices" },
      { status: 500 }
    );
  }
}
