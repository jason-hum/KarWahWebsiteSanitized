import { NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { requireCsrf } from "@/lib/csrf.server";
import { formatSenderAddress } from "@/lib/emails/format";
import {
  buildContactConfirmationEmail,
  buildContactNotificationEmail,
} from "@/lib/emails";

export const runtime = "nodejs";

const schema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  message: z.string().min(1).max(5000),
  subject: z.string().max(120).optional(),
  company: z.string().max(120).optional(),
  phone: z.string().max(40).optional(),
});


// toy, per-instance only. use redis/upstash for real.
const buckets = new Map<string, { count: number; ts: number }>();
function allow(ip: string, limit = 3, windowMs = 60_000) {
  const now = Date.now();
  const b = buckets.get(ip);
  if (!b || now - b.ts > windowMs) { buckets.set(ip, { count: 1, ts: now }); return true; }
  if (b.count >= limit) return false; b.count += 1; return true;
}

export async function POST(req: Request) {
  if (!process.env.RESEND_API_KEY) throw new Error("missing RESEND_API_KEY");
  const resend = new Resend(process.env.RESEND_API_KEY!);
  requireCsrf(req);   

  try {
    // basic content-type expectation (still works if client forgets it)
    const ct = req.headers.get("content-type") || "";
    if (!ct.includes("application/json")) {
      // not fatal, but you can enforce if you want
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "0.0.0.0";
    if (!allow(ip)) return NextResponse.json({ error: "rate limited" }, { status: 429 });

    const raw = await req.json();
    const { name, email, message, subject, company, phone } = schema.parse(raw);

    // prevent header injection / goofy subjects
    const safeSubject =
      `${subject ?? "contact form"} from ${name}${company ? ` at ${company}` : ""}`
        .replace(/[\r\n]/g, " ")
        .slice(0, 120);

    // prove the email call works
    if (process.env.EMAIL_TEST === "skip") {
      return NextResponse.json({ ok: true, note: "skipped provider" });
    }

    const fromEmail = process.env.SUPPORT_EMAIL;
    const opsEmail = process.env.OPS_EMAIL;
    if (!fromEmail || !opsEmail) {
      console.error("contact: missing SUPPORT_EMAIL or OPS_EMAIL");
      return NextResponse.json({ error: "email not configured" }, { status: 500 });
    }
    const fromAddress = formatSenderAddress(fromEmail, "support");
    
    // send (use your verified domain here)
    const notification = buildContactNotificationEmail({
      name,
      email,
      message,
      subject: safeSubject,
      company,
      phone,
      ip,
    });
    const { error } = await resend.emails.send({
      from: fromAddress,
      to: opsEmail,
      replyTo: email,
      subject: notification.subject,
      text: notification.text,
    });
    if (error) {
        console.error("resend failed:", {
          name: error.name,
          message: error.message,
          statusCode: error,
        });
        return NextResponse.json(
          { error: "email provider failure", code: "RESEND_SEND_FAILED" },
          { status: 502 }
        );
      }

      const confirmation = buildContactConfirmationEmail({
        name,
        email,
        message,
        subject: safeSubject,
        company,
        phone,
        ip,
      });
      const { error: confirmationError } = await resend.emails.send({
        from: fromAddress,
        to: email,
        subject: confirmation.subject,
        text: confirmation.text,
      });
      if (confirmationError) {
        console.error("resend confirmation failed:", {
          name: confirmationError.name,
          message: confirmationError.message,
          statusCode: confirmationError,
        });
      }

      return NextResponse.json({ ok: true });
    } catch (err: unknown) {
      console.error("contact route crash:", {
        name: err instanceof Error ? err.name : 'Unknown',
        message: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
      });
      return NextResponse.json({ error: "internal server error" }, { status: 500 });
    }
}
