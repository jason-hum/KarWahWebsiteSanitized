import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import CatalogClient from "./CatalogClient";
import CatalogMobileSearch from "@/components/catalog/CatalogMobileSearch";
import FloatingCartButton from "@/components/layout/FloatingCartButton";
import { serializeProducts } from "@/types/client-product";
import { getAuth } from "@/lib/auth/auth";
import { getProductListWithMeta } from "@/lib/products";
import { getCatalogMetadata } from "@/lib/catalog-metadata.server";
import { getFixedPricePromoMap } from "@/lib/promotions";
import { getLocale, getTranslations } from "next-intl/server";

// Use dynamic rendering to ensure search params work correctly
// ISR caching is disabled to prevent stale filter/sort results
export const dynamic = "force-dynamic";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const locale = await getLocale();
  const sp = await searchParams;
  const q = (sp.q ?? "").toString().trim().toLowerCase();
  const category = (sp.category ?? "").toString();
  const brand = (sp.brand ?? "").toString();
  const sortParam = (sp.sort ?? "default").toString();
  const sort: "default" | "az" | "za" =
    sortParam === "az" || sortParam === "za" || sortParam === "default"
      ? sortParam
      : "default";
  const pageParam = Number(sp.page ?? 1);
  const page = Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : 1;
  const t = await getTranslations("catalog");

  const pageSize = 20;
  
  // Fetch product list, metadata, and promo map in parallel
  const [{ items, total }, catalogMetadata, user, promoMap] = await Promise.all([
    getProductListWithMeta({ q, category, brand, sort, page, pageSize, locale }),
    getCatalogMetadata(),
    getAuth(),
    getFixedPricePromoMap(),
  ]);
  const isAuth = user !== null;
  const isBuyer = user?.role === "BUYER";
  const canRequestProduct = Boolean(user && isBuyer && user.customerId);
  const serialized_products = serializeProducts(items, promoMap);

  // Cart count loaded client-side via SWR in FloatingCartButton for better TTFB
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <Container maxWidth="lg" sx={{ paddingTop: "48px" }}>
        <Typography
          variant="h4"
          component="h1"
          sx={{ mb: 3, fontWeight: 700 }}
        >
          {t("page_title")}
        </Typography>

        {/* Mobile search pill */}
        <CatalogMobileSearch defaultSearch={q} />

        {/* Pass all data to client component for view toggle handling */}
        <CatalogClient
          products={serialized_products}
          categories={catalogMetadata.categories}
          brands={catalogMetadata.brands}
          categoryBrandPairs={catalogMetadata.categoryBrandPairs}
          categoryToBrandsMap={catalogMetadata.categoryToBrandsMap}
          brandToCategoriesMap={catalogMetadata.brandToCategoriesMap}
          isAuth={isAuth}
          canRequestProduct={canRequestProduct}
          defaultCategory={category}
          defaultBrand={brand}
          defaultSearch={q}
          defaultSort={sort}
          page={page}
          totalPages={totalPages}
          total={total}
        />
      </Container>

      {/* Floating cart button for mobile catalog - always visible when cart has items */}
      <FloatingCartButton isBuyer={isBuyer} alwaysShow />
    </>
  );
}
