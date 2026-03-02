import { NextResponse } from "next/server";
import { recomputeInventoryHealthSnapshot } from "@/lib/admin/inventory-health";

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
    const result = await recomputeInventoryHealthSnapshot({ now });

    return NextResponse.json({
      ok: true,
      ...result,
      ts: now.toISOString(),
    });
  } catch (error) {
    console.error("Inventory health cron failed:", error);
    return NextResponse.json(
      {
        ok: false,
        error: "inventory_health_failed",
        ts: now.toISOString(),
      },
      { status: 500 }
    );
  }
}
