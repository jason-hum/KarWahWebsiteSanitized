import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import {
  clearCustomersCache,
  getCachedCustomers,
  setCachedCustomers,
} from "./cache";

export async function GET(req: Request) {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const cached = getCachedCustomers(searchParams);
    if (cached) {
      return NextResponse.json(cached);
    }
    const limit = parseInt(searchParams.get("limit") ?? "50");
    const offset = parseInt(searchParams.get("offset") ?? "0");
    const sortByRaw = searchParams.get("sortBy") ?? "name";
    const sortOrderRaw = searchParams.get("sortOrder") ?? "asc";
    const sortOrder = sortOrderRaw === "desc" ? "desc" : "asc";
    const allowedSortKeys = new Set([
      "name",
      "address",
      "primaryUser",
      "lastOrderDate",
      "spend30d",
      "totalOrders",
      "creditLimitCents",
      "netDays",
    ]);
    const sortBy = allowedSortKeys.has(sortByRaw) ? sortByRaw : "name";

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        include: {
          users: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
          orders: {
            select: {
              id: true,
              total: true,
              createdAt: true,
              status: true,
            },
            orderBy: {
              createdAt: "desc",
            },
            take: 1,
          },
          _count: {
            select: {
              orders: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: limit,
        skip: offset,
      }),
      prisma.customer.count(),
    ]);

    // Calculate stats
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [activeCount, newThisMonth] = await Promise.all([
      prisma.customer.count({
        where: {
          orders: {
            some: {
              createdAt: {
                gte: thirtyDaysAgo,
              },
            },
          },
        },
      }),
      prisma.customer.count({
        where: {
          createdAt: {
            gte: firstDayOfMonth,
          },
        },
      }),
    ]);

    // Calculate 30-day spend for each customer
    const customersWithSpend = await Promise.all(
      customers.map(async (customer) => {
        const orders30d = await prisma.order.findMany({
          where: {
            customerId: customer.id,
            createdAt: {
              gte: thirtyDaysAgo,
            },
          },
          select: {
            total: true,
          },
        });

        const spend30d = orders30d.reduce((sum, order) => sum + order.total, 0);
        const lastOrder = customer.orders[0];

        return {
          ...customer,
          spend30d,
          lastOrderDate: lastOrder?.createdAt || null,
          totalOrders: customer._count.orders,
        };
      })
    );

    const resolveSortValue = (customer: (typeof customersWithSpend)[number]) => {
      switch (sortBy) {
        case "name":
          return customer.name ?? "";
        case "address":
          return customer.address ?? "";
        case "primaryUser":
          return (
            customer.users[0]?.name ??
            customer.users[0]?.email ??
            ""
          );
        case "lastOrderDate":
          return customer.lastOrderDate
            ? new Date(customer.lastOrderDate).getTime()
            : null;
        case "spend30d":
          return customer.spend30d ?? 0;
        case "totalOrders":
          return customer.totalOrders ?? 0;
        case "creditLimitCents":
          return customer.creditLimitCents ?? null;
        case "netDays":
          return customer.netDays ?? null;
        default:
          return customer.name ?? "";
      }
    };

    customersWithSpend.sort((a, b) => {
      const aValue = resolveSortValue(a);
      const bValue = resolveSortValue(b);

      if (aValue === null && bValue === null) return 0;
      if (aValue === null) return 1;
      if (bValue === null) return -1;

      if (typeof aValue === "number" && typeof bValue === "number") {
        return sortOrder === "asc" ? aValue - bValue : bValue - aValue;
      }

      const aText = String(aValue);
      const bText = String(bValue);
      const comparison = aText.localeCompare(bText);
      return sortOrder === "asc" ? comparison : -comparison;
    });

    const stats = {
      active: activeCount,
      newThisMonth,
      total,
      creditOnHold: 0, // Placeholder - could check credit limits vs outstanding
    };

    const payload = {
      customers: customersWithSpend,
      stats,
      total,
      limit,
      offset,
    };

    setCachedCustomers(searchParams, payload);
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Error fetching customers:", error);
    return NextResponse.json(
      { error: "Failed to fetch customers" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      return NextResponse.json(
        { error: "Customer name is required" },
        { status: 400 }
      );
    }

    let kwCustomerId: number | null = null;
    if (
      body.kw_customer_id !== undefined &&
      body.kw_customer_id !== null &&
      body.kw_customer_id !== ""
    ) {
      const parsedKw = parseInt(String(body.kw_customer_id), 10);
      if (Number.isNaN(parsedKw)) {
        return NextResponse.json(
          { error: "KW Customer ID must be a number" },
          { status: 400 }
        );
      }
      kwCustomerId = parsedKw;
    }

    const address =
      typeof body.address === "string" && body.address.trim()
        ? body.address.trim()
        : null;

    const priceGroupCode =
      typeof body.priceGroupCode === "string" &&
      body.priceGroupCode.trim()
        ? body.priceGroupCode.trim()
        : null;

    const percentBp =
      typeof body.percent_bp === "number" && !Number.isNaN(body.percent_bp)
        ? body.percent_bp
        : null;

    const absoluteOffCents =
      typeof body.absolute_off_cents === "number" &&
      !Number.isNaN(body.absolute_off_cents)
        ? body.absolute_off_cents
        : null;

    const creditLimitCents =
      typeof body.creditLimitCents === "number" &&
      !Number.isNaN(body.creditLimitCents)
        ? body.creditLimitCents
        : null;

    const netDays =
      typeof body.netDays === "number" && !Number.isNaN(body.netDays)
        ? body.netDays
        : null;

    const customer = await prisma.customer.create({
      data: {
        name,
        kw_customer_id: kwCustomerId,
        address,
        priceGroupCode,
        percent_bp: percentBp,
        absolute_off_cents: absoluteOffCents,
        creditLimitCents,
        netDays,
      },
    });

    clearCustomersCache();
    return NextResponse.json({ customer }, { status: 201 });
  } catch (error) {
    console.error("Error creating customer:", error);
    return NextResponse.json(
      { error: "Failed to create customer" },
      { status: 500 }
    );
  }
}
