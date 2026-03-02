import "server-only";

import crypto from "crypto";

export const ADMIN_INVITE_TTL_MINUTES = 30;
export const ADMIN_INVITE_TTL_MS = ADMIN_INVITE_TTL_MINUTES * 60 * 1000;

export function generateAdminInviteToken() {
  return crypto.randomBytes(32).toString("base64url");
}

export function getAdminInviteExpiresAt() {
  return new Date(Date.now() + ADMIN_INVITE_TTL_MS);
}

export function hashAdminInviteToken(rawToken: string) {
  const pepper = process.env.ADMIN_INVITE_PEPPER;
  if (!pepper) {
    throw new Error("Missing ADMIN_INVITE_PEPPER");
  }

  return crypto.createHash("sha256").update(rawToken + pepper).digest("hex");
}
