import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { serializeProducts } from "@/types/client-product";
import { getProductListWithMeta } from "@/lib/products";
import { getFixedPricePromoMap } from "@/lib/promotions";

export const dynamic = "force-dynamic";

function resolveLocale(requestLocale?: string) {
  if (!requestLocale) return "en";
  return requestLocale.split(",")[0].split("-")[0];
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").toString().trim();
  const limitParam = Number(searchParams.get("limit") ?? 60);
  const limit = Math.max(5, Math.min(limitParam, 80));
  const pageParam = Number(searchParams.get("page") ?? 1);
  const page = Math.max(1, Number.isFinite(pageParam) ? pageParam : 1);
  const includeOutOfStock = searchParams.get("includeOutOfStock") === "true";

  const headerList = await headers();
  const localeParam =
    searchParams.get("locale") ??
    headerList.get("x-current-locale") ??
    headerList.get("accept-language");
  const locale = resolveLocale(localeParam ?? "en");

  // Now uses global cache + in-memory filtering (much faster)
  const [{ items, total }, promoMap] = await Promise.all([
    getProductListWithMeta({
      q,
      locale,
      page,
      pageSize: limit,
      includeOutOfStock,
    }),
    getFixedPricePromoMap(),
  ]);

  const serialized = serializeProducts(items, promoMap);

  return NextResponse.json({ items: serialized, total }, { status: 200 });
}

