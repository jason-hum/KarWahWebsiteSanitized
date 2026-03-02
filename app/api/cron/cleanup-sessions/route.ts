import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

function isAuthorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  const auth = req.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const now = new Date();

  try {
    const result = await prisma.session.deleteMany({
      where: { expiresAt: { lt: now } },
    });

    return NextResponse.json({
      ok: true,
      deleted: result.count,
      ts: now.toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "cleanup_failed",
        ts: now.toISOString(),
      },
      { status: 500 }
    );
  }
}
