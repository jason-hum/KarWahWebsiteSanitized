// app/(shop)/catalog/@modal/(..)products/[...slug]/page.tsx
import { getProduct } from "@/lib/products";
import { getAuth } from "@/lib/auth/auth";
import { serializeProduct } from "@/types/client-product";
import { getFixedPricePromoMap } from "@/lib/promotions";
import ProductQuickViewClient from "./ProductQuickViewClient";
import { extractItemNumberFromSlug } from "@/lib/formatting/sanitizeUrl";

export default async function ProductQuickViewPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  // slug is now an array, join it to reconstruct the full path
  const fullSlug = slug.join("/");
  
  // Extract item_number from slug (handles both "123" and "123/description-slug" formats)
  const itemNumber = extractItemNumberFromSlug(fullSlug);
  
  const [auth, product, promoMap] = await Promise.all([
    getAuth(),
    getProduct(itemNumber),
    getFixedPricePromoMap(),
  ]);
  const p = product ? serializeProduct(product, promoMap) : null;

  return (
    <ProductQuickViewClient
      slug={fullSlug}
      product={p}
      isAuth={!!auth}
    />
  );
}