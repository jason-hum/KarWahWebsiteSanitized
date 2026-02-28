"use server";

import { Role } from "@prisma/client";
import crypto from "crypto";
import { hash } from "bcryptjs";
import { Resend } from "resend";
import { formatSenderAddress } from "@/lib/emails/format";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth/auth";
import { getTranslations } from "next-intl/server";
import { buildAccountApprovalEmail } from "@/lib/emails";
import {
  ACTIVATION_TOKEN_TTL_DAYS,
  ACTIVATION_TOKEN_TTL_MS,
} from "@/lib/auth/const";

export type NewCustomerInput = {
  name: string;
  kw_customer_id?: number;
  address?: string;
  percent_bp?: number;
  absolute_off_cents: number;
  creditLimitCents: number;
  netDays: number;
};

export type ApproveForNewCustomer = {
  requestId: string;
  mode: "NEW_CUSTOMER";
  customer: NewCustomerInput;
};

export type ApproveForExistingCustomer = {
  requestId: string;
  mode: "EXISTING_CUSTOMER";
  customerId: string; // existing pk — keep consistent with schema
};

export type ApproveAccountRequestParams =
  | ApproveForNewCustomer
  | ApproveForExistingCustomer;

function generateActivationToken(): string {
  // cryptographically strong, url-safe token (not jwt) for one-shot activation
  return crypto.randomBytes(32).toString("base64url");
}

export async function approveAccountRequest(
  params: ApproveAccountRequestParams
) {
  const auth = await getAuth();
  const tErrors = await getTranslations("errors");
  const tAccount = await getTranslations("admin.accountRequests.errors");
  if (!auth || auth.role !== "ADMIN") {
    throw new Error(tErrors("unauthorized"));
  }

  // generate raw token + hashed version for db (prevent db leak → account takeover)
  const token = generateActivationToken();
  const tokenHash = await hash(token, 10); // bcrypt is slow by design; fine for one-off activation

  const { user, requestEmail, tokenId } = await prisma.$transaction(
    async (tx) => {
      const req = await tx.accountRequest.findUnique({
        where: { id: params.requestId },
      });
      if (!req) throw new Error(tAccount("not_found"));
      if (req.status !== "PENDING")
        throw new Error(tAccount("already_processed"));

      const normalizedEmail = req.email.trim().toLowerCase();

      // prevent duplicate users on the same email
      const existingUser = await tx.user.findUnique({
        where: { email: normalizedEmail },
      });
      if (existingUser) throw new Error(tAccount("user_exists"));

      // sanity guardrail (left commented): prevents double-approval race conditions
      // if (req.status !== 'PENDING') throw new Error('request already processed');

      let customerId: string;

      if (params.mode === "NEW_CUSTOMER") {
        // create new b2b customer profile rn; this is the “tenant side” object
        const customer = await tx.customer.create({
          data: {
            name: params.customer.name,
            kw_customer_id: params.customer.kw_customer_id,
            address: params.customer.address,
            percent_bp: params.customer.percent_bp,
            absolute_off_cents: params.customer.absolute_off_cents,
            creditLimitCents: params.customer.creditLimitCents,
            netDays: params.customer.netDays,
          },
        });
        customerId = customer.id;
      } else {
        // approving someone to join an existing customer org; real apps should:
        // - ensure req.email belongs to that org
        // - ensure no conflicting primary-user logic
        // - validate access control invariants
        customerId = params.customerId;
      }

      // user is created only after customer is confirmed; email not verified yet
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          name: req.name ?? "Guest",
          role: Role.BUYER,
          customerId,
          isEmailVerified: false,
        },
      });

      // store a hashed activation token w/ expiry for short-lived verification flow
      const tokenRow = await tx.activationToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + ACTIVATION_TOKEN_TTL_MS),
        },
      });

      // flip request from pending → approved; also gives us metadata (email)
      await tx.accountRequest.update({
        where: { id: req.id },
        data: {
          status: "APPROVED",
          processedAt: new Date(),
          processedById: auth.id,
        },
      });

      // surface both the user object + the originating request email
      return { user, requestEmail: req.email, tokenId: tokenRow.id };
    }
  );

  // construct activation link (still includes raw token — user-facing only)
  const baseUrl = process.env.APP_BASE_URL;
  const link = `${baseUrl}/activate?token=${encodeURIComponent(token)}&id=${encodeURIComponent(tokenId)}`;

  try {
    const resendKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.NOREPLY_EMAIL;
    if (!resendKey || !fromEmail) {
      console.error("account-approval: missing RESEND_API_KEY or NOREPLY_EMAIL");
      return { user };
    }
    const sender = formatSenderAddress(fromEmail, "noreply");

    const resend = new Resend(resendKey);
    const emailTemplate = buildAccountApprovalEmail({
      name: user.name ?? "there",
      activationLink: link,
      activationDays: ACTIVATION_TOKEN_TTL_DAYS,
    });
    const { error } = await resend.emails.send({
      from: sender,
      to: requestEmail,
      subject: emailTemplate.subject,
      html: emailTemplate.html,
    });

    if (error) {
      // log for ops visibility; optional: retry queue or failure status in db
      console.error("failed to send activation email", error);
    }
  } catch (err) {
    console.error("error sending activation email", err);
  }

  return { user };
}

export async function rejectAccountRequest(requestId: string) {
  const auth = await getAuth();
  const tErrors = await getTranslations("errors");
  if (!auth || auth.role !== "ADMIN") {
    throw new Error(tErrors("unauthorized"));
  }

  await prisma.accountRequest.update({
    where: { id: requestId },
    data: {
      status: "REJECTED",
      processedAt: new Date(),
      processedById: auth.id,
    },
  });

  return { ok: true };
}
