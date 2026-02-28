"use server";

import { Role } from "@prisma/client";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { reauthenticateUser } from "@/lib/auth/reauthenticate";
import {
  generateAdminInviteToken,
  getAdminInviteExpiresAt,
  hashAdminInviteToken,
} from "@/lib/tokens/adminInvite";
import { sendAdminInviteRequestEmail } from "@/lib/emails/sendAdminInviteRequestEmail";

type CreateAdminInviteInput = {
  email: string;
  confirmEmail: string;
  name: string;
  password: string;
};

export type CreateAdminInviteResult = {
  success?: boolean;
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

function formatExpiryForEmail(expiresAt: Date) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Montreal",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  });
  return formatter.format(expiresAt);
}

export async function createAdminInviteRequest(
  input: CreateAdminInviteInput
): Promise<CreateAdminInviteResult> {
  const auth = await requireAdmin();
  if (!auth) {
    return { formError: "Admin access required." };
  }

  const email = String(input.email || "");
  const confirmEmail = String(input.confirmEmail || "");
  const name = String(input.name || "").trim();
  const password = String(input.password || "");
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedConfirm = confirmEmail.trim().toLowerCase();

  const fieldErrors: Record<string, string> = {};
  if (!normalizedEmail) fieldErrors.email = "Email is required.";
  if (!normalizedConfirm) fieldErrors.confirmEmail = "Confirm Email is required.";
  if (normalizedEmail && normalizedConfirm && normalizedEmail !== normalizedConfirm) {
    fieldErrors.confirmEmail = "Confirm Email must match.";
  }
  if (!name) fieldErrors.name = "Name is required.";
  if (!password) fieldErrors.password = "Password is required.";

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  const passwordOk = await reauthenticateUser(auth.id, password);
  if (!passwordOk) {
    return { fieldErrors: { password: "Invalid password." } };
  }

  const adminUser = await prisma.user.findUnique({
    where: { id: auth.id },
    select: { name: true, email: true },
  });

  if (!adminUser?.email) {
    return { formError: "Admin account not found." };
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });
  if (existingUser) {
    return { formError: "A user with this email already exists." };
  }

  const rawToken = generateAdminInviteToken();
  let tokenHash: string;
  try {
    tokenHash = hashAdminInviteToken(rawToken);
  } catch (error) {
    console.error("admin-invite: missing pepper", error);
    return { formError: "Failed to create admin request." };
  }
  const expiresAt = getAdminInviteExpiresAt();
  const { ip, ua } = await getRequestMetadata();

  try {
    await prisma.adminInvite.create({
      data: {
        email: normalizedEmail,
        name,
        role: Role.ADMIN,
        tokenHash,
        expiresAt,
        createdByUserId: auth.id,
        ipCreated: ip,
        uaCreated: ua,
      },
    });
  } catch (error) {
    console.error("admin-invite: failed to create invite", error);
    return { formError: "Failed to create admin request." };
  }

  const baseUrl = (process.env.APP_BASE_URL ?? "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
  const magicLink = `${baseUrl}/auth/admin-accept?token=${encodeURIComponent(
    rawToken
  )}`;

  try {
    await sendAdminInviteRequestEmail({
      requestedByName: adminUser.name ?? "Admin",
      requestedByEmail: adminUser.email,
      invitedEmail: normalizedEmail,
      invitedName: name,
      expiresAtLabel: formatExpiryForEmail(expiresAt),
      magicLink,
    });
  } catch (error) {
    console.error("admin-invite: email send failed", error);
  }

  return { success: true };
}
