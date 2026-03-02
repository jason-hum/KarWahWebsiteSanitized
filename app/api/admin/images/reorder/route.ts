import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ReorderUpdate = {
  id: string;
  sortOrder: number;
};

export async function PATCH(request: NextRequest) {
  try {
    const auth = await getAuth();
    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { updates } = body as { updates: ReorderUpdate[] };

    if (!Array.isArray(updates) || updates.length === 0) {
      return NextResponse.json(
        { error: "Invalid updates array" },
        { status: 400 }
      );
    }

    // Validate all updates first
    for (const update of updates) {
      if (!update.id || typeof update.sortOrder !== "number") {
        return NextResponse.json(
          { error: "Each update must have id and sortOrder" },
          { status: 400 }
        );
      }
    }

    // Update sortOrder in transaction
    await prisma.$transaction(
      updates.map((u) =>
        prisma.productImage.update({
          where: { id: u.id },
          data: { sortOrder: u.sortOrder },
        })
      )
    );

    return NextResponse.json({
      success: true,
      message: `Reordered ${updates.length} image${updates.length === 1 ? "" : "s"}`,
    });
  } catch (error) {
    console.error("Reorder images error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

