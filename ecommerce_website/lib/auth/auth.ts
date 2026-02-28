// lib/auth.ts
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, SLIDING_TTL_MS } from "./const";

export type AuthUser = { id: string; role: string, name: string, customerId: string | null };

export function isBuyerOrAdmin(role?: string) {
  return role === "BUYER" || role === "ADMIN";
}

export async function getAuth(): Promise<AuthUser | null> {
  const c = await cookies(); // not async
  const sid = c.get(SESSION_COOKIE)?.value;
  if (!sid) return null;

  // fetch only what we need
  const sesh = await prisma.session.findUnique({
    where: { id: sid },
    select: {
      id: true,
      expiresAt: true,
      user: {
        select: {
          id: true,
          role: true, // assumes Role { key: string }
          name: true,
          customerId: true,
        },
      },
    },
  });

  if (!sesh) return null;
  if (!sesh.user) return null; // foreign key drift / deleted user
  if (sesh.expiresAt.getTime() <= Date.now()) return null;

  // optional: sliding expiration to keep active sessions alive
  // remove this block if you want fixed lifetimes
  try {
    await prisma.session.update({
      where: { id: sesh.id },
      data: { expiresAt: new Date(Date.now() + SLIDING_TTL_MS) },
      select: { id: true }, // keep response tiny
    });
  } catch {
    // ignore; don’t break auth if extend fails
  }

  return { id: sesh.user.id, role: sesh.user.role, name: sesh.user.name, customerId: sesh.user.customerId ?? null };
}
