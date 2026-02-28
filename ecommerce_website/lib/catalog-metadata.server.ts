import { cache } from "react";
import { getCategories, getBrands, getCategoryBrandPairs } from "@/lib/products";

export type CatalogMetadata = {
  categories: Awaited<ReturnType<typeof getCategories>>;
  brands: Awaited<ReturnType<typeof getBrands>>;
  categoryBrandPairs: Awaited<ReturnType<typeof getCategoryBrandPairs>>;
  categoryToBrandsMap: Record<string, string[]>;
  brandToCategoriesMap: Record<string, string[]>;
};

/**
 * Pre-compute category-brand relationship maps server-side
 * to eliminate client-side computation in CatalogControlBar
 * 
 * Cached per request using React cache
 */
export const getCatalogMetadata = cache(async (): Promise<CatalogMetadata> => {
  const [categories, brands, categoryBrandPairs] = await Promise.all([
    getCategories(),
    getBrands(),
    getCategoryBrandPairs(),
  ]);

  // Pre-compute maps server-side to avoid client-side computation
  const categoryToBrands = new Map<string, string[]>();
  const brandToCategories = new Map<string, string[]>();

  for (const pair of categoryBrandPairs) {
    if (!pair.category_en || !pair.brand_en) continue;

    // Build category -> brands map
    const catBrands = categoryToBrands.get(pair.category_en) || [];
    if (!catBrands.includes(pair.brand_en)) {
      catBrands.push(pair.brand_en);
      categoryToBrands.set(pair.category_en, catBrands);
    }

    // Build brand -> categories map
    const brandCats = brandToCategories.get(pair.brand_en) || [];
    if (!brandCats.includes(pair.category_en)) {
      brandCats.push(pair.category_en);
      brandToCategories.set(pair.brand_en, brandCats);
    }
  }

  return {
    categories,
    brands,
    categoryBrandPairs,
    categoryToBrandsMap: Object.fromEntries(categoryToBrands),
    brandToCategoriesMap: Object.fromEntries(brandToCategories),
  };
});
