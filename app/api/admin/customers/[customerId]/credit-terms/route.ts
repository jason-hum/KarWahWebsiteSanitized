import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";

/**
 * PATCH - Update customer credit terms
 * Allows admin to set credit limit and payment terms (net days)
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { customerId } = await params;
    const { creditLimitCents, netDays } = await req.json();

    // Validate inputs
    if (creditLimitCents !== undefined && creditLimitCents !== null) {
      if (typeof creditLimitCents !== "number" || creditLimitCents < 0) {
        return NextResponse.json(
          { error: "Invalid credit limit" },
          { status: 400 }
        );
      }
    }

    if (netDays !== undefined && netDays !== null) {
      if (typeof netDays !== "number" || netDays < 0 || netDays > 365) {
        return NextResponse.json(
          { error: "Invalid net days (must be between 0-365)" },
          { status: 400 }
        );
      }
    }

    // Update customer credit terms
    const customer = await prisma.customer.update({
      where: { id: customerId },
      data: {
        creditLimitCents:
          creditLimitCents !== undefined ? creditLimitCents : undefined,
        netDays: netDays !== undefined ? netDays : undefined,
      },
      select: {
        id: true,
        name: true,
        creditLimitCents: true,
        netDays: true,
        kw_customer_id: true,
      },
    });

    return NextResponse.json({
      success: true,
      customer,
    });
  } catch (error) {
    console.error("Error updating customer credit terms:", error);
    return NextResponse.json(
      { error: "Failed to update credit terms" },
      { status: 500 }
    );
  }
}

/**
 * GET - Retrieve customer credit terms
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { customerId } = await params;

    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      select: {
        id: true,
        name: true,
        kw_customer_id: true,
        creditLimitCents: true,
        netDays: true,
        orders: {
          select: {
            id: true,
            total: true,
            status: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 10,
        },
      },
    });

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    // Calculate current outstanding balance (unpaid orders)
    const outstandingBalance = customer.orders
      .filter((order) => order.status !== "FULFILLED" && order.status !== "CANCELED")
      .reduce((sum, order) => sum + order.total, 0);

    return NextResponse.json({
      customer: {
        id: customer.id,
        name: customer.name,
        kw_customer_id: customer.kw_customer_id,
        creditLimitCents: customer.creditLimitCents,
        netDays: customer.netDays,
        outstandingBalance,
        recentOrders: customer.orders,
      },
    });
  } catch (error) {
    console.error("Error fetching customer credit terms:", error);
    return NextResponse.json(
      { error: "Failed to fetch credit terms" },
      { status: 500 }
    );
  }
}

