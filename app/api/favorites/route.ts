import { NextResponse } from "next/server";
import { getAuth, isBuyerOrAdmin } from "@/lib/auth/auth";
import { getSavedProductsForUser } from "@/lib/products";
import { serializeProducts } from "@/types/client-product";
import { getFixedPricePromoMap } from "@/lib/promotions";
import { getErrorMessages } from "@/lib/api/errors";

export async function GET() {
  const auth = await getAuth();
  const tErrors = await getErrorMessages();
  if (!auth || !isBuyerOrAdmin(auth.role)) {
    return NextResponse.json({ error: tErrors("unauthorized") }, { status: 401 });
  }

  const [savedProducts, promoMap] = await Promise.all([
    getSavedProductsForUser(auth.id),
    getFixedPricePromoMap(),
  ]);
  return NextResponse.json({
    products: serializeProducts(savedProducts, promoMap),
  });
}
