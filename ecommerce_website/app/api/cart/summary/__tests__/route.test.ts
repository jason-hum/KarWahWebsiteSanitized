import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getAuthMock,
  getActiveCartSummaryMock,
  headersMock,
  getTranslationsMock,
} = vi.hoisted(() => ({
  getAuthMock: vi.fn(),
  getActiveCartSummaryMock: vi.fn(),
  headersMock: vi.fn(),
  getTranslationsMock: vi.fn(),
}));

vi.mock("@/lib/auth/auth", () => ({
  getAuth: getAuthMock,
}));

vi.mock("@/lib/cart/getActiveCartSummary", () => ({
  getActiveCartSummary: getActiveCartSummaryMock,
}));

vi.mock("next/headers", () => ({
  headers: headersMock,
}));

vi.mock("next-intl/server", () => ({
  getTranslations: getTranslationsMock,
}));

import { GET } from "@/app/api/cart/summary/route";

describe("GET /api/cart/summary", () => {
  beforeEach(() => {
    getAuthMock.mockReset();
    getActiveCartSummaryMock.mockReset();
    headersMock.mockReset();
    getTranslationsMock.mockReset();

    headersMock.mockResolvedValue({
      get: () => "en-US,en;q=0.8",
    });

    getTranslationsMock.mockResolvedValue((key: string) => `t:${key}`);
  });

  it("returns 401 for unauthenticated users", async () => {
    getAuthMock.mockResolvedValue(null);

    const response = await GET();
    const payload = await response.json();

    expect(response.status).toBe(401);
    expect(payload).toEqual({ error: "t:unauthorized" });
  });

  it("returns 401 for non-buyer roles", async () => {
    getAuthMock.mockResolvedValue({
      id: "u1",
      role: "ADMIN",
      name: "Admin",
      customerId: "c1",
    });

    const response = await GET();

    expect(response.status).toBe(401);
  });

  it("returns 400 when buyer has no customerId", async () => {
    getAuthMock.mockResolvedValue({
      id: "u1",
      role: "BUYER",
      name: "Buyer",
      customerId: null,
    });

    const response = await GET();
    const payload = await response.json();

    expect(response.status).toBe(400);
    expect(payload).toEqual({ error: "t:general" });
  });

  it("returns cart summary for valid buyers", async () => {
    getAuthMock.mockResolvedValue({
      id: "u1",
      role: "BUYER",
      name: "Buyer",
      customerId: "c1",
    });
    getActiveCartSummaryMock.mockResolvedValue({ lineItemCount: 9 });

    const response = await GET();
    const payload = await response.json();

    expect(getActiveCartSummaryMock).toHaveBeenCalledWith({
      userId: "u1",
      customerId: "c1",
    });
    expect(response.status).toBe(200);
    expect(payload).toEqual({ lineItemCount: 9 });
  });

  it("uses x-locale header when present", async () => {
    headersMock.mockResolvedValue({
      get: (key: string) => (key === "x-locale" ? "fr-CA" : null),
    });
    getAuthMock.mockResolvedValue(null);

    await GET();

    expect(getTranslationsMock).toHaveBeenCalledWith({
      locale: "fr",
      namespace: "errors",
    });
  });
});
