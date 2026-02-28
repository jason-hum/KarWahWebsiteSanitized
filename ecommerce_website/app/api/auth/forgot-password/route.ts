import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Resend } from "resend";
import { hash } from "bcryptjs";
import { randomBytes } from "crypto";
import { formatSenderAddress } from "@/lib/emails/format";
import { buildPasswordResetEmail } from "@/lib/emails";
import { PASSWORD_RESET_TOKEN_TTL_MS } from "@/lib/auth/const";

// Simple in-memory rate limiting
const bucket = new Map<string, { count: number; resetAt: number }>();

function allow(ip: string, limit = 3, windowMs = 60_000) {
  const now = Date.now();
  const b = bucket.get(ip) || { count: 0, resetAt: now + windowMs };
  if (now >= b.resetAt) bucket.set(ip, { count: 1, resetAt: now + windowMs });
  else {
    if (b.count >= limit) return false;
    b.count += 1;
  }
  return true;
}

function generateResetToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "0.0.0.0";
    if (!allow(ip, 3, 60_000)) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }

    const body = await req.json();
    const { email } = body;

    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "email_required" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, email: true, name: true, passwordHash: true },
    });

    // Always return success to prevent email enumeration
    if (!user || !user.passwordHash) {
      return NextResponse.json({ success: true });
    }

    // Generate token
    const token = generateResetToken();
    const tokenHash = await hash(token, 10);

    // Store token in database
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token: tokenHash,
        expiresAt: new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_MS),
      },
    });

    // Send email
    const resendKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.NOREPLY_EMAIL;
    if (!resendKey || !fromEmail) {
      console.error("password-reset: missing RESEND_API_KEY or NOREPLY_EMAIL");
      return NextResponse.json({ success: true }); // Still return success to user
    }
    const fromAddress = formatSenderAddress(fromEmail, "noreply");

    const resend = new Resend(resendKey);
    const baseUrl = process.env.APP_BASE_URL || "http://localhost:3000";
    const resetLink = `${baseUrl}/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(user.email)}`;

    try {
      const emailTemplate = buildPasswordResetEmail({
        name: user.name,
        resetLink,
      });
      const { error } = await resend.emails.send({
        from: fromAddress,
        to: user.email,
        subject: emailTemplate.subject,
        html: emailTemplate.html,
      });

      if (error) {
        console.error("Failed to send password reset email:", error);
      }
    } catch (err) {
      console.error("Error sending password reset email:", err);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Password reset error:", err);
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}
