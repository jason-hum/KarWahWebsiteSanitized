"use server";

import { Role } from "@prisma/client";
import argon2 from "argon2";
import { compare } from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, SLIDING_TTL_MS } from "@/lib/auth/const";
import { getTranslations } from "next-intl/server";
import { isPasswordValid } from "@/lib/auth/password";

type ActionState = {
  fieldErrors?: Record<string, string>;
  formError?: string;
};

export async function activateAccountAction(
  _prev: ActionState,
  fd: FormData
): Promise<ActionState> {
  const t = await getTranslations("activate.errors");
  const token = String(fd.get("token") || "");
  const tokenId = String(fd.get("tokenId") || "");
  const password = String(fd.get("password") || "");
  const confirm = String(fd.get("confirm") || "");

  const errs: Record<string, string> = {};
  if (!token || !tokenId) return { formError: t("invalid_or_expired") };
  if (!password) errs.password = t("password_required");
  if (password && !isPasswordValid(password)) {
    errs.password = t("password_requirements");
  }
  if (password !== confirm) errs.confirm = t("password_mismatch");
  if (Object.keys(errs).length) return { fieldErrors: errs };

  const activation = await prisma.activationToken.findUnique({
    where: { id: tokenId },
    include: { user: true },
  });

  if (
    !activation ||
    activation.usedAt ||
    activation.expiresAt.getTime() <= Date.now()
  ) {
    return { formError: t("link_expired") };
  }

  const tokenOk = await compare(token, activation.tokenHash);
  if (!tokenOk) return { formError: t("invalid_token") };

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 64 * 1024,
    timeCost: 3,
    parallelism: 1,
  });

  const session = await prisma.$transaction(async (tx) => {
    await tx.activationToken.update({
      where: { id: tokenId },
      data: { usedAt: new Date() },
    });

    await tx.user.update({
      where: { id: activation.userId },
      data: {
        passwordHash,
        isEmailVerified: true,
        role: activation.user.role === Role.ADMIN ? Role.ADMIN : Role.BUYER,
      },
    });

    return tx.session.create({
      data: {
        userId: activation.userId,
        expiresAt: new Date(Date.now() + SLIDING_TTL_MS),
      },
    });
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, session.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SLIDING_TTL_MS / 1000,
  });

  const redirectTarget = activation.user.role === Role.ADMIN ? "/dashboard" : "/account";
  redirect(redirectTarget);
}
