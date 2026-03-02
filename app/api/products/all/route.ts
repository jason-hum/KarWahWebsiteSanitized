import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { serializeProducts } from "@/types/client-product";
import { getFilteredAndSortedProducts } from "@/lib/products/cache";
import { getFixedPricePromoMap } from "@/lib/promotions";

export const dynamic = "force-dynamic";

function resolveLocale(requestLocale?: string) {
  if (!requestLocale) return "en";
  return requestLocale.split(",")[0].split("-")[0];
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").toString().trim();
  const includeOutOfStock = searchParams.get("includeOutOfStock") === "true";
  const limitParam = Number(searchParams.get("limit") ?? 0);
  const limit =
    Number.isFinite(limitParam) && limitParam > 0 ? Math.floor(limitParam) : undefined;

  const headerList = await headers();
  const localeParam =
    searchParams.get("locale") ??
    headerList.get("x-current-locale") ??
    headerList.get("accept-language");
  const locale = resolveLocale(localeParam ?? "en");

  // Get filtered products and promo map in parallel
  const [filtered, promoMap] = await Promise.all([
    getFilteredAndSortedProducts(includeOutOfStock, {
      q,
      locale,
      sort: "default",
    }),
    getFixedPricePromoMap(),
  ]);

  // Apply limit if specified
  const items = limit ? filtered.slice(0, limit) : filtered;

  const serialized = serializeProducts(items, promoMap);

  return NextResponse.json(
    { items: serialized, total: serialized.length },
    { status: 200 }
  );
}
