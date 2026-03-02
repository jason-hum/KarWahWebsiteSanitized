import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getAuthMock,
  findManyMock,
  countMock,
  estimateCartTotalsMock,
} = vi.hoisted(() => ({
  getAuthMock: vi.fn(),
  findManyMock: vi.fn(),
  countMock: vi.fn(),
  estimateCartTotalsMock: vi.fn(),
}));

vi.mock("@/lib/auth/auth", () => ({
  getAuth: getAuthMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    cart: {
      findMany: findManyMock,
      count: countMock,
    },
  },
}));

vi.mock("@/lib/cart/summary", () => ({
  estimateCartTotals: estimateCartTotalsMock,
}));

import { GET } from "@/app/api/admin/carts/route";

describe("Admin carts API", () => {
  beforeEach(() => {
    getAuthMock.mockReset();
    findManyMock.mockReset();
    countMock.mockReset();
    estimateCartTotalsMock.mockReset();
    estimateCartTotalsMock.mockReturnValue({
      distinctItems: 1,
      totalQty: 2,
      subtotalCents: 400,
      partialSubtotalCents: 400,
      pricingComplete: true,
    });
  });

  it("returns 401 when not authenticated", async () => {
    getAuthMock.mockResolvedValue(null);

    const response = await GET(new Request("http://localhost/api/admin/carts"));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
  });

  it("returns 401 for non-admin users", async () => {
    getAuthMock.mockResolvedValue({
      id: "user-1",
      role: "BUYER",
      name: "Tester",
      customerId: null,
    });

    const response = await GET(new Request("http://localhost/api/admin/carts"));

    expect(response.status).toBe(401);
  });

  it("normalizes query params and returns mapped carts", async () => {
    getAuthMock.mockResolvedValue({
      id: "admin-1",
      role: "ADMIN",
      name: "Admin",
      customerId: null,
    });

    const updatedAt = new Date("2026-02-20T12:00:00.000Z");
    const createdAt = new Date("2026-02-19T12:00:00.000Z");

    findManyMock.mockResolvedValue([
      {
        id: "cart-1",
        status: "ACTIVE",
        sessionId: "session-1",
        createdAt,
        updatedAt,
        customer: { id: "c1", name: "Name", name1: null, name2: null, kw_customer_id: 123 },
        user: { id: "u1", email: "u@example.com", name: "User", role: "BUYER" },
        order: { id: "o1", status: "CONFIRMED" },
        items: [{ qty: 2, unitPriceSnapshotCents: 200 }],
      },
    ]);
    countMock.mockResolvedValue(1);

    const response = await GET(
      new Request(
        "http://localhost/api/admin/carts?status=active&range=24h&nonEmptyOnly=false&q=123&limit=100&offset=-9"
      )
    );

    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.total).toBe(1);
    expect(payload.limit).toBe(50);
    expect(payload.offset).toBe(0);
    expect(payload.carts).toHaveLength(1);
    expect(payload.carts[0]).toEqual({
      id: "cart-1",
      status: "ACTIVE",
      sessionId: "session-1",
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
      customer: { id: "c1", name: "Name", name1: null, name2: null, kw_customer_id: 123 },
      user: { id: "u1", email: "u@example.com", name: "User", role: "BUYER" },
      order: { id: "o1", status: "CONFIRMED" },
      summary: {
        distinctItems: 1,
        totalQty: 2,
        subtotalCents: 400,
        partialSubtotalCents: 400,
        pricingComplete: true,
      },
    });

    const where = findManyMock.mock.calls[0][0].where;
    expect(where.status).toBe("ACTIVE");
    expect(where.items).toBeUndefined();
    expect(where.updatedAt.gte).toBeInstanceOf(Date);
    expect(where.OR).toHaveLength(5);
    expect(where.OR).toContainEqual({ customer: { kw_customer_id: 123 } });

    expect(findManyMock.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        take: 50,
        skip: 0,
        orderBy: { updatedAt: "desc" },
      })
    );
  });

  it("defaults to non-empty carts and default pagination for invalid params", async () => {
    getAuthMock.mockResolvedValue({
      id: "admin-1",
      role: "ADMIN",
      name: "Admin",
      customerId: null,
    });

    findManyMock.mockResolvedValue([]);
    countMock.mockResolvedValue(0);

    const response = await GET(
      new Request("http://localhost/api/admin/carts?status=unknown&range=all&limit=NaN&offset=NaN")
    );

    expect(response.status).toBe(200);

    const args = findManyMock.mock.calls[0][0];
    expect(args.where.status).toBeUndefined();
    expect(args.where.updatedAt).toBeUndefined();
    expect(args.where.items).toEqual({ some: {} });
    expect(args.take).toBe(25);
    expect(args.skip).toBe(0);
  });

  it("returns 500 when persistence layer throws", async () => {
    getAuthMock.mockResolvedValue({
      id: "admin-1",
      role: "ADMIN",
      name: "Admin",
      customerId: null,
    });

    findManyMock.mockRejectedValue(new Error("db failure"));
    countMock.mockResolvedValue(0);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await GET(new Request("http://localhost/api/admin/carts"));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Failed to fetch carts" });
    expect(errorSpy).toHaveBeenCalled();

    errorSpy.mockRestore();
  });
});
