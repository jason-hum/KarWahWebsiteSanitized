import "server-only";

import argon2 from "argon2";
import { prisma } from "@/lib/prisma";

export async function reauthenticateUser(userId: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });

  if (!user?.passwordHash) {
    return false;
  }

  return argon2.verify(user.passwordHash, password);
}
