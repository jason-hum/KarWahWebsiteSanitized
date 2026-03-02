import { NextRequest, NextResponse } from "next/server";
import { getAuth, isBuyerOrAdmin } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { getErrorMessages } from "@/lib/api/errors";

export async function GET(req: NextRequest) {
  const auth = await getAuth();
  const tErrors = await getErrorMessages();
  if (!auth || !isBuyerOrAdmin(auth.role)) {
    return NextResponse.json({ error: tErrors("unauthorized") }, { status: 401 });
  }

  const idsParam = req.nextUrl.searchParams.get("ids") ?? "";
  const ids: string[] = idsParam
    .split(",")
    .map((id: string) => id.trim())
    .filter((id: string) => id.length > 0);
  if (ids.length === 0) {
    return NextResponse.json({ saved: [] });
  }

  const uniqueIds = Array.from(new Set<string>(ids));
  const favorites = await prisma.favorite.findMany({
    where: {
      userId: auth.id,
      productId: { in: uniqueIds },
    },
    select: { productId: true },
  });

  const savedSet = new Set(favorites.map((favorite) => favorite.productId));
  const saved = uniqueIds.filter((id: string) => savedSet.has(id));

  return NextResponse.json({ saved });
}
