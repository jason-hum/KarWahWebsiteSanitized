import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { recomputeInventoryHealthSnapshot } from "@/lib/admin/inventory-health";

export async function POST() {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await recomputeInventoryHealthSnapshot();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("Error recomputing inventory health:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to recompute inventory health" },
      { status: 500 }
    );
  }
}
