import { NextResponse } from "next/server";
import { Resend } from "resend";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import {
  normalizeProductRequestPayload,
} from "@/lib/product-request";
import { formatSenderAddress } from "@/lib/emails/format";
import {
  buildProductRequestConfirmationEmail,
  formatProductRequestEmail,
} from "@/lib/emails";

export const runtime = "nodejs";

const buckets = new Map<string, { count: number; ts: number }>();

function allow(userId: string, limit = 3, windowMs = 60_000) {
  const now = Date.now();
  const bucket = buckets.get(userId);
  if (!bucket || now - bucket.ts > windowMs) {
    buckets.set(userId, { count: 1, ts: now });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

export async function POST(req: Request) {
  const auth = await getAuth();
  if (!auth || auth.role !== "BUYER" || !auth.customerId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!allow(auth.id)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let payload: ReturnType<typeof normalizeProductRequestPayload>;
  try {
    payload = normalizeProductRequestPayload(await req.json());
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  try {
    if (!process.env.RESEND_API_KEY) {
      console.error("product-request: RESEND_API_KEY not set");
      return NextResponse.json({ error: "server_error" }, { status: 500 });
    }

    const opsEmail = process.env.OPS_EMAIL;
    const fromEmail = process.env.SUPPORT_EMAIL;
    if (!opsEmail || !fromEmail) {
      console.error("product-request: missing OPS_EMAIL or SUPPORT_EMAIL");
      return NextResponse.json({ error: "server_error" }, { status: 500 });
    }
    const fromAddress = formatSenderAddress(fromEmail, "support");

    const user = await prisma.user.findUnique({
      where: { id: auth.id },
      select: {
        name: true,
        email: true,
        customer: {
          select: {
            id: true,
            name: true,
            name1: true,
            name2: true,
            kw_customer_id: true,
          },
        },
      },
    });

    if (!user?.email || !user.customer) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    const customerName =
      user.customer.name1 || user.customer.name2 || user.customer.name || "Customer";

    const { subject, text } = formatProductRequestEmail({
      customerName,
      customerId: user.customer.id ?? auth.customerId,
      userName: user.name ?? "Customer",
      userEmail: user.email,
      productName: payload.productName,
      quantity: payload.quantity,
      urgency: payload.urgency,
      notes: payload.notes,
      searchQuery: payload.searchQuery,
      timestamp: new Date().toISOString(),
    });

    const resend = new Resend(process.env.RESEND_API_KEY);
    const ccRequester = process.env.CC_REQUESTER?.toLowerCase() === "true";
    const notification = await resend.emails.send({
      from: fromAddress,
      to: opsEmail,
      subject,
      text,
      replyTo: user.email,
      ...(ccRequester ? { cc: user.email } : {}),
    });

    if (notification.error) {
      console.error("product-request: resend failed", {
        name: notification.error.name,
        message: notification.error.message,
        statusCode: notification.error.statusCode,
      });
      return NextResponse.json({ error: "email_failed" }, { status: 502 });
    }

    const confirmation = buildProductRequestConfirmationEmail({
      userName: user.name ?? user.email,
      productName: payload.productName,
      quantity: payload.quantity,
      urgency: payload.urgency,
      notes: payload.notes,
      searchQuery: payload.searchQuery,
    });

    const { error: confirmationError } = await resend.emails.send({
      from: fromAddress,
      to: user.email,
      subject: confirmation.subject,
      text: confirmation.text,
    });
    if (confirmationError) {
      console.error("product-request: confirmation send failed", {
        name: confirmationError.name,
        message: confirmationError.message,
        statusCode: confirmationError.statusCode,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("product-request: unhandled error", {
      name: err instanceof Error ? err.name : "Unknown",
      message: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    });
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
