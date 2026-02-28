import { describe, expect, it, vi } from "vitest";

import {
  ADMIN_INVITE_TTL_MS,
  generateAdminInviteToken,
  getAdminInviteExpiresAt,
  hashAdminInviteToken,
} from "@/lib/tokens/adminInvite";

describe("admin invite token helpers", () => {
  it("generates a url-safe random token", () => {
    const token = generateAdminInviteToken();

    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(token.length).toBeGreaterThanOrEqual(43);
  });

  it("computes expiry from ttl", () => {
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1_000);

    const expiresAt = getAdminInviteExpiresAt();

    expect(expiresAt.toISOString()).toBe(new Date(1_000 + ADMIN_INVITE_TTL_MS).toISOString());
    nowSpy.mockRestore();
  });

  it("throws when pepper is not configured", () => {
    process.env.ADMIN_INVITE_PEPPER = "";

    expect(() => hashAdminInviteToken("raw-token")).toThrow(
      "Missing ADMIN_INVITE_PEPPER"
    );
  });

  it("hashes token with pepper deterministically", () => {
    process.env.ADMIN_INVITE_PEPPER = "pepper-value";

    const hash = hashAdminInviteToken("raw-token");

    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).toBe(hashAdminInviteToken("raw-token"));
    expect(hash).not.toBe(hashAdminInviteToken("other-token"));
  });
});
