import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const snapshots = await prisma.inventoryHealthSnapshot.findMany({
      include: {
        product: {
          select: {
            item_number: true,
            item_description: true,
            category_num: true,
            brand_en: true,
          },
        },
      },
      orderBy: {
        productId: "asc",
      },
    });

    return NextResponse.json({ snapshots });
  } catch (error) {
    console.error("Error fetching inventory health:", error);
    return NextResponse.json(
      { error: "Failed to fetch inventory health" },
      { status: 500 }
    );
  }
}
