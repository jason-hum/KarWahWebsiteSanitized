import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import argon2 from "argon2";
import { Role } from "@prisma/client";
import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { Resend } from "resend";
import { formatSenderAddress } from "@/lib/emails/format";
import {
  buildAccountRequestConfirmationEmail,
  buildAccountRequestNotificationEmail,
} from "@/lib/emails";

const SLIDING_TTL_MS = 1000 * 60 * 60 * 24; // 1d (optional)

type ActionState = {
  fieldErrors?: Record<string, string>;
  formError?: string;
  values?: Record<string, string>; // echo-back values on error
  success?: boolean
};

export async function loginAction(
  prev: ActionState,
  fd: FormData
): Promise<ActionState> {
  "use server";
  const tErrors = await getTranslations("errors");
  const email = String(fd.get("email") || "");
  const password = String(fd.get("password") || "");

  // validate + verify
  const errs: Record<string, string> = {};
  if (!email) errs.email = tErrors("required");
  if (!password) errs.password = tErrors("required");
  if (Object.keys(errs).length) return { fieldErrors: errs, values: { email } };

  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { id: true, email: true, passwordHash: true, role: true },
  });

  if (!user) return { formError: tErrors("invalid_credentials") };

  if (!user.passwordHash) return { formError: tErrors("invalid_credentials") };

  // argon2
  const ok = await argon2.verify(user.passwordHash, password);

  if (!ok) return { formError: tErrors("invalid_credentials") };

  const session = await prisma.session.create({
    data: { userId: user.id, expiresAt: new Date(Date.now() + SLIDING_TTL_MS) }, // 1d
  });

  const cookieStore = await cookies();
  cookieStore.set("session", session.id, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SLIDING_TTL_MS / 1000,
  });

  if (user.role === "ADMIN") {
    redirect("/dashboard");
  }

  if (user.role === "BUYER") {
    redirect("/account");
  }

  redirect("/");
}

// Account request action
export async function accountRequestAction(
  prev: ActionState,
  fd: FormData
): Promise<ActionState> {
  "use server";
  const tErrors = await getTranslations("errors");
  const email = String(fd.get("email") || "");
  const company = String(fd.get("company") || "");
  const name = String(fd.get("name") || "");
  const note = String(fd.get("note") || "");
  const normalizedEmail = email.trim().toLowerCase();

  const errs: Record<string, string> = {};
  if (!normalizedEmail) errs.email = tErrors("required");
  if (!name) errs.name = tErrors("required");
  if (!company) errs.company = tErrors("required");

  if (Object.keys(errs).length) {
    return { fieldErrors: errs, values: { email, name, company } }; // <-- echo back
  }

  try {
    const existing = await prisma.accountRequest.findFirst({
      where: { email: normalizedEmail },
    });

    const submittedAt = new Date();

    if (existing) {
      await prisma.accountRequest.update({
        where: { id: existing.id },
        data: {
          email: normalizedEmail,
          company,
          message: note,
          name,
          status: "PENDING",
          processedAt: null,
          processedById: null,
        },
      });
    } else {
      await prisma.accountRequest.create({
        data: {
          email: normalizedEmail,
          company,
          message: note,
          name,
          status: "PENDING",
        },
      });
    }

    const resendKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.NOREPLY_EMAIL;
    const opsEmail = process.env.OPS_EMAIL;

    if (resendKey && fromEmail) {
      const resend = new Resend(resendKey);
      const sender = formatSenderAddress(fromEmail, "noreply");
      const notification = buildAccountRequestNotificationEmail({
        name,
        email: normalizedEmail,
        company,
        note,
        submittedAt,
      });
      const confirmation = buildAccountRequestConfirmationEmail({
        name,
        email: normalizedEmail,
        company,
        note,
        submittedAt,
      });

      const sends = [];
      if (opsEmail) {
        sends.push(
          resend.emails.send({
            from: sender,
            to: opsEmail,
            subject: notification.subject,
            text: notification.text,
            replyTo: normalizedEmail,
          })
        );
      } else {
        console.error("account-request: OPS_EMAIL not set");
      }

      sends.push(
        resend.emails.send({
          from: sender,
          to: normalizedEmail,
          subject: confirmation.subject,
          text: confirmation.text,
        })
      );

      const results = await Promise.allSettled(sends);
      for (const result of results) {
        if (result.status === "rejected") {
          console.error("account-request: resend failed", result.reason);
        }
      }
    } else {
      console.error("account-request: missing RESEND_API_KEY or NOREPLY_EMAIL");
    }

    return { success: true, values: { email, name, company } };

  } catch (err: unknown) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2002") {
        return { formError: tErrors("email_in_use") };
      }
    }
    if (err instanceof Error) {
      console.error(err.message, err.stack);
    } else {
      console.error("non-error thrown", err);
    }
    return { formError: tErrors("internal") };
  }
}

export async function registerAction(
  prev: ActionState,
  fd: FormData
): Promise<ActionState> {
  "use server";
  const tErrors = await getTranslations("errors");
  const email = String(fd.get("email") || "");
  const name = String(fd.get("name") || "");
  const company = String(fd.get("company") || "");
  const password = String(fd.get("password") || "");
  const confirm = String(fd.get("confirmPassword") || "");

  const errs: Record<string, string> = {};
  if (!email) errs.email = tErrors("required");
  if (!name) errs.name = tErrors("required");
  if (!company) errs.company = tErrors("required");
  if (!password) errs.password = tErrors("required");
  if (password !== confirm) errs.confirmPassword = tErrors("passwords_do_not_match");
  if (Object.keys(errs).length) {
    return { fieldErrors: errs, values: { email, company } }; // <-- echo back
  }

  try {
    const hash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 64 * 1024, // 64 MiB
      timeCost: 3,
      parallelism: 1,
    });
    const user = await prisma.user.create({
      data: {
        email: email.trim().toLowerCase(),
        passwordHash: hash,
        role: Role.BUYER,
        name: name
      },
    });

    // create user, hash pw, etc.
    const session = await prisma.session.create({
      data: {
        userId: user.id,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
      }, // 1d
    });

    const cookieStore = await cookies();
    cookieStore.set("session", session.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SLIDING_TTL_MS / 1000,
    });
  } catch (err: unknown) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2002") {
        return { formError: tErrors("email_in_use") };
      }
    }
    if (err instanceof Error) {
      console.error(err.message, err.stack);
    } else {
      console.error("non-error thrown", err);
    }
    return { formError: tErrors("internal") };
  }

  redirect("/account");
}
