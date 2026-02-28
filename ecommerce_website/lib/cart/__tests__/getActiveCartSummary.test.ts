import { beforeEach, describe, expect, it, vi } from "vitest";

const { findFirstMock } = vi.hoisted(() => ({
  findFirstMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    cart: {
      findFirst: findFirstMock,
    },
  },
}));

import { getActiveCartSummary } from "@/lib/cart/getActiveCartSummary";

describe("getActiveCartSummary", () => {
  beforeEach(() => {
    findFirstMock.mockReset();
  });

  it("returns line item count when active cart exists", async () => {
    findFirstMock.mockResolvedValue({
      _count: { items: 4 },
    });

    const result = await getActiveCartSummary({
      userId: "user-1",
      customerId: "customer-1",
    });

    expect(result).toEqual({ lineItemCount: 4 });
    expect(findFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: "user-1",
          customerId: "customer-1",
          status: "ACTIVE",
        }),
      })
    );
  });

  it("returns zero when no active cart exists", async () => {
    findFirstMock.mockResolvedValue(null);

    const result = await getActiveCartSummary({
      userId: "user-2",
      customerId: "customer-2",
    });

    expect(result).toEqual({ lineItemCount: 0 });
  });
});
