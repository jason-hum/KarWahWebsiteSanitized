import { NextResponse } from "next/server";
import { CartStatus, Prisma } from "@prisma/client";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { estimateCartTotals } from "@/lib/cart/summary";

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 50;

const RANGE_HOURS: Record<string, number> = {
  "24h": 24,
  "7d": 24 * 7,
  "30d": 24 * 30,
};

export async function GET(req: Request) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const statusParam = url.searchParams.get("status") ?? "all";
    const rangeParam = url.searchParams.get("range") ?? "7d";
    const nonEmptyOnlyParam = url.searchParams.get("nonEmptyOnly");
    const searchTerm = url.searchParams.get("q")?.trim() ?? "";
    const limitParam = Number(url.searchParams.get("limit") ?? DEFAULT_LIMIT);
    const offsetParam = Number(url.searchParams.get("offset") ?? "0");

    const limit = Number.isNaN(limitParam)
      ? DEFAULT_LIMIT
      : Math.min(Math.max(limitParam, 5), MAX_LIMIT);
    const offset = Number.isNaN(offsetParam) ? 0 : Math.max(offsetParam, 0);
    const includeNonEmpty = nonEmptyOnlyParam === "false" ? false : true;

    const where: Prisma.CartWhereInput = {};

    if (statusParam && statusParam !== "all") {
      const normalized = statusParam.toUpperCase();
      if (Object.values(CartStatus).includes(normalized as CartStatus)) {
        where.status = normalized as CartStatus;
      }
    }

    if (rangeParam && rangeParam !== "all" && RANGE_HOURS[rangeParam]) {
      const hours = RANGE_HOURS[rangeParam];
      where.updatedAt = {
        gte: new Date(Date.now() - hours * 60 * 60 * 1000),
      };
    }

    if (includeNonEmpty) {
      where.items = { some: {} };
    }

    if (searchTerm) {
      const searchFilters: Prisma.CartWhereInput[] = [];
      searchFilters.push({ id: { contains: searchTerm, mode: "insensitive" } });
      searchFilters.push({
        sessionId: { contains: searchTerm, mode: "insensitive" },
      });
      searchFilters.push({
        customer: {
          OR: [
            { name: { contains: searchTerm, mode: "insensitive" } },
            { name1: { contains: searchTerm, mode: "insensitive" } },
            { name2: { contains: searchTerm, mode: "insensitive" } },
          ],
        },
      });
      searchFilters.push({
        user: {
          email: { contains: searchTerm, mode: "insensitive" },
        },
      });
      const kwId = parseInt(searchTerm, 10);
      if (!Number.isNaN(kwId)) {
        searchFilters.push({
          customer: { kw_customer_id: kwId },
        });
      }
      where.OR = searchFilters;
    }

    const [carts, total] = await Promise.all([
      prisma.cart.findMany({
        where,
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              name1: true,
              name2: true,
              kw_customer_id: true,
            },
          },
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              role: true,
            },
          },
          order: {
            select: {
              id: true,
              status: true,
            },
          },
          items: {
            select: {
              qty: true,
              unitPriceSnapshotCents: true,
            },
          },
        },
        orderBy: {
          updatedAt: "desc",
        },
        take: limit,
        skip: offset,
      }),
      prisma.cart.count({ where }),
    ]);

    const payload = carts.map((cart) => {
      const summary = estimateCartTotals(cart.items);
      return {
        id: cart.id,
        status: cart.status,
        sessionId: cart.sessionId,
        createdAt: cart.createdAt.toISOString(),
        updatedAt: cart.updatedAt.toISOString(),
        customer: cart.customer,
        user: cart.user,
        order: cart.order
          ? { id: cart.order.id, status: cart.order.status }
          : null,
        summary,
      };
    });

    return NextResponse.json({
      carts: payload,
      total,
      limit,
      offset,
    });
  } catch (error) {
    console.error("Error fetching admin carts:", error);
    return NextResponse.json(
      { error: "Failed to fetch carts" },
      { status: 500 }
    );
  }
}
