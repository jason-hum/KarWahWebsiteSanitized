"use server";

import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import * as argon2 from "argon2";
import { compare } from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { SLIDING_TTL_MS } from "@/lib/auth/const";

type ActionState = {
  fieldErrors?: Record<string, string>;
  formError?: string;
};

export async function resetPasswordAction(
  _prev: ActionState,
  fd: FormData
): Promise<ActionState> {
  const t = await getTranslations("reset_password.errors");
  const token = String(fd.get("token") || "");
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const confirm = String(fd.get("confirm") || "");

  const errs: Record<string, string> = {};
  if (!token || !email) return { formError: t("invalid_or_expired") };
  if (!password) errs.password = t("password_required");
  if (password !== confirm) errs.confirm = t("password_mismatch");
  if (Object.keys(errs).length) return { fieldErrors: errs };

  // Find user
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, role: true },
  });

  if (!user) {
    return { formError: t("invalid_or_expired") };
  }

  // Find valid reset token
  const resetToken = await prisma.passwordResetToken.findFirst({
    where: {
      userId: user.id,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!resetToken) {
    return { formError: t("link_expired") };
  }

  // Verify token
  const tokenOk = await compare(token, resetToken.token);
  if (!tokenOk) {
    return { formError: t("invalid_token") };
  }

  // Hash new password
  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 64 * 1024,
    timeCost: 3,
    parallelism: 1,
  });

  // Update password and mark token as used
  const session = await prisma.$transaction(async (tx) => {
    await tx.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() },
    });

    await tx.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    // Create session for automatic login
    return tx.session.create({
      data: {
        userId: user.id,
        expiresAt: new Date(Date.now() + SLIDING_TTL_MS),
      },
    });
  });

  // Set session cookie
  const cookieStore = await cookies();
  cookieStore.set("session", session.id, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SLIDING_TTL_MS / 1000,
  });

  const redirectTarget = user.role === Role.ADMIN ? "/dashboard" : "/account";
  redirect(redirectTarget);
}

