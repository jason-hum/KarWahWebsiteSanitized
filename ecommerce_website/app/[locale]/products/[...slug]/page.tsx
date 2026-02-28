import ProductQuickViewClient from "@/app/[locale]/(shop)/catalog/@modal/(..)products/[...slug]/ProductQuickViewClient";
import type { ProductReferrer } from "@/types/product-referrer";
import { getAuth } from "@/lib/auth/auth";
import { getProduct } from "@/lib/products";
import { serializeProduct } from "@/types/client-product";
import { getFixedPricePromoMap } from "@/lib/promotions";
import { notFound } from "next/navigation";
import { extractItemNumberFromSlug } from "@/lib/formatting/sanitizeUrl";
import FloatingCartButton from "@/components/layout/FloatingCartButton";

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<{ ref?: string | string[] | undefined }>;
}) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  // slug is now an array, join it to reconstruct the full path
  const fullSlug = slug.join("/");
  
  // Extract item_number from slug (handles both "123" and "123/description-slug" formats)
  const itemNumber = extractItemNumberFromSlug(fullSlug);
  
  const [auth, product, promoMap] = await Promise.all([
    getAuth(),
    getProduct(itemNumber),
    getFixedPricePromoMap(),
  ]);

  if (!product) {
    notFound();
  }

  const p = serializeProduct(product, promoMap);

  const refParam = resolvedSearchParams?.ref;
  const resolvedRef =
    Array.isArray(refParam)
      ? refParam.at(-1) ?? null
      : refParam ?? null;
  const referrer: ProductReferrer | null =
    resolvedRef === "promotions"
      ? "promotions"
      : resolvedRef === "catalog"
        ? "catalog"
        : null;

  const isBuyer = auth?.role === "BUYER";

  return (
    <>
      <ProductQuickViewClient
        slug={fullSlug}
        product={p}
        isAuth={!!auth}
        variant="page"
        referrer={referrer}
      />
      {/* Floating cart button for mobile product pages */}
      <FloatingCartButton isBuyer={isBuyer} alwaysShow />
    </>
  );
}
