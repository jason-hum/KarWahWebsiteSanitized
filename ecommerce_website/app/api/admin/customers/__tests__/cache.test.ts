import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearCustomersCache,
  getCachedCustomers,
  setCachedCustomers,
} from "@/app/api/admin/customers/cache";

describe("admin customers in-memory cache", () => {
  beforeEach(() => {
    clearCustomersCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses a stable key regardless of URLSearchParams order", () => {
    const first = new URLSearchParams();
    first.set("q", "noodle");
    first.set("page", "2");

    const second = new URLSearchParams();
    second.set("page", "2");
    second.set("q", "noodle");

    setCachedCustomers(first, { customers: [1, 2] });

    expect(getCachedCustomers(second)).toEqual({ customers: [1, 2] });
  });

  it("returns null after ttl expiry", () => {
    const nowSpy = vi.spyOn(Date, "now");
    nowSpy.mockReturnValue(1_000);

    const params = new URLSearchParams("q=rice");
    setCachedCustomers(params, { customers: ["A"] });

    nowSpy.mockReturnValue(31_001);
    expect(getCachedCustomers(params)).toBeNull();
  });

  it("clears all cache entries", () => {
    const params = new URLSearchParams("q=oil");

    setCachedCustomers(params, { customers: ["B"] });
    clearCustomersCache();

    expect(getCachedCustomers(params)).toBeNull();
  });
});
