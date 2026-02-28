"use server";

import { Role } from "@prisma/client";
import argon2 from "argon2";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isPasswordValid } from "@/lib/auth/password";
import { SESSION_COOKIE, SLIDING_TTL_MS } from "@/lib/auth/const";
import { hashAdminInviteToken } from "@/lib/tokens/adminInvite";

type ActionState = {
  fieldErrors?: Record<string, string>;
  formError?: string;
};

async function getRequestMetadata() {
  const headerStore = await headers();
  const forwardedFor = headerStore.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || headerStore.get("x-real-ip");
  const ua = headerStore.get("user-agent");

  return {
    ip: ip || null,
    ua: ua || null,
  };
}

export async function acceptAdminInviteAction(
  _prev: ActionState,
  fd: FormData
): Promise<ActionState> {
  const token = String(fd.get("token") || "");
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const confirm = String(fd.get("confirmPassword") || "");

  const fieldErrors: Record<string, string> = {};
  if (!token) {
    return {
      formError: "This link has expired. Ask an administrator to create a new request.",
    };
  }
  if (!email) fieldErrors.email = "Email is required.";
  if (!password) fieldErrors.password = "Password is required.";
  if (!confirm) fieldErrors.confirmPassword = "Confirm Password is required.";
  if (password && !isPasswordValid(password)) {
    fieldErrors.password = "Password does not meet requirements.";
  }
  if (password && confirm && password !== confirm) {
    fieldErrors.confirmPassword = "Passwords do not match.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  let tokenHash: string;
  try {
    tokenHash = hashAdminInviteToken(token);
  } catch (error) {
    console.error("admin-accept: missing pepper", error);
    return {
      formError: "This link has expired. Ask an administrator to create a new request.",
    };
  }

  const invite = await prisma.adminInvite.findUnique({
    where: { tokenHash },
  });

  if (!invite) {
    return {
      formError: "This link has expired. Ask an administrator to create a new request.",
    };
  }

  if (invite.usedAt) {
    return { formError: "This link has already been used." };
  }

  if (invite.expiresAt.getTime() <= Date.now()) {
    return {
      formError: "This link has expired. Ask an administrator to create a new request.",
    };
  }

  if (invite.email !== email) {
    return { formError: "Email does not match this invitation." };
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existingUser) {
    return { formError: "A user with this email already exists." };
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 64 * 1024,
    timeCost: 3,
    parallelism: 1,
  });

  const now = new Date();
  const { ip, ua } = await getRequestMetadata();

  const session = await prisma.$transaction(async (tx) => {
    const updated = await tx.adminInvite.updateMany({
      where: {
        id: invite.id,
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: { usedAt: now, ipUsed: ip, uaUsed: ua },
    });

    if (updated.count === 0) {
      return null;
    }

    const user = await tx.user.create({
      data: {
        email: invite.email,
        name: invite.name,
        role: Role.ADMIN,
        passwordHash,
        isEmailVerified: true,
      },
    });

    return tx.session.create({
      data: {
        userId: user.id,
        expiresAt: new Date(Date.now() + SLIDING_TTL_MS),
      },
    });
  });

  if (!session) {
    return { formError: "This link has already been used." };
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, session.id, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SLIDING_TTL_MS / 1000,
  });

  redirect("/dashboard");
}
