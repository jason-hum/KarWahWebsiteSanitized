"use server";

import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import * as argon2 from "argon2";
import { getTranslations } from "next-intl/server";
import { revalidatePath } from "next/cache";
import { isPasswordValid } from "@/lib/auth/password";

type ActionState = {
  fieldErrors?: Record<string, string>;
  formError?: string;
  success?: boolean;
};

export async function changeEmailAction(
  _prev: ActionState,
  fd: FormData
): Promise<ActionState> {
  const t = await getTranslations("account.errors");
  const auth = await getAuth();

  if (!auth) {
    return { formError: t("unauthorized") };
  }

  const newEmail = String(fd.get("newEmail") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");

  const errs: Record<string, string> = {};
  if (!newEmail) errs.newEmail = t("required");
  if (!password) errs.password = t("required");
  if (Object.keys(errs).length) return { fieldErrors: errs };

  // Verify password
  const user = await prisma.user.findUnique({
    where: { id: auth.id },
    select: { passwordHash: true, email: true },
  });

  if (!user || !user.passwordHash) {
    return { formError: t("invalid_password") };
  }

  const passwordOk = await argon2.verify(user.passwordHash, password);
  if (!passwordOk) {
    return { formError: t("invalid_password") };
  }

  // Check if email is already in use
  if (newEmail !== user.email) {
    const existingUser = await prisma.user.findUnique({
      where: { email: newEmail },
    });

    if (existingUser) {
      return { formError: t("email_in_use") };
    }

    // Update email
    await prisma.user.update({
      where: { id: auth.id },
      data: { email: newEmail },
    });
  }

  revalidatePath("/account");
  return { success: true };
}

export async function changePasswordAction(
  _prev: ActionState,
  fd: FormData
): Promise<ActionState> {
  const t = await getTranslations("account.errors");
  const auth = await getAuth();

  if (!auth) {
    return { formError: t("unauthorized") };
  }

  const currentPassword = String(fd.get("currentPassword") || "");
  const newPassword = String(fd.get("newPassword") || "");
  const confirmPassword = String(fd.get("confirmPassword") || "");

  const errs: Record<string, string> = {};
  if (!currentPassword) errs.currentPassword = t("required");
  if (!newPassword) errs.newPassword = t("required");
  if (!confirmPassword) errs.confirmPassword = t("required");
  if (newPassword && !isPasswordValid(newPassword)) {
    errs.newPassword = t("password_requirements");
  }
  if (newPassword && confirmPassword && newPassword !== confirmPassword) {
    errs.confirmPassword = t("password_mismatch");
  }
  if (Object.keys(errs).length) return { fieldErrors: errs };

  // Verify current password
  const user = await prisma.user.findUnique({
    where: { id: auth.id },
    select: { passwordHash: true },
  });

  if (!user || !user.passwordHash) {
    return { formError: t("invalid_password") };
  }

  const passwordOk = await argon2.verify(user.passwordHash, currentPassword);
  if (!passwordOk) {
    return { formError: t("invalid_current_password") };
  }

  // Hash new password
  const newPasswordHash = await argon2.hash(newPassword, {
    type: argon2.argon2id,
    memoryCost: 64 * 1024,
    timeCost: 3,
    parallelism: 1,
  });

  // Update password
  await prisma.user.update({
    where: { id: auth.id },
    data: { passwordHash: newPasswordHash },
  });

  revalidatePath("/account");
  return { success: true };
}
