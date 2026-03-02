// lib/prisma.ts
import { PrismaClient } from "@prisma/client";

declare global {
  // allow global `var prisma` in dev
  // prevents new client on every hot reload
  // (works bc `var` augments globalThis in ts)
  var prisma: PrismaClient | undefined;
}

export const prisma =
  global.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") global.prisma = prisma;