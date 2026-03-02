import { unstable_cache } from "next/cache";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { normalizeProductMedia } from "./index";
import type { Prisma } from "@prisma/client";

export const PRODUCTS_CACHE_TAG = "products";
export const PRODUCTS_CACHE_REVALIDATE = 300; // 5 minutes

type ProductWithImages = Prisma.ProductGetPayload<{
  include: { images: true };
}>;

type ProductCache = {
  products: ProductWithImages[];
  productMap: Record<string, ProductWithImages>;
};

/**
 * Fetch all products from database and build lookup map
 * This is the raw database call that gets cached
 */
async function fetchAllProductsFromDB(
  includeOutOfStock: boolean
): Promise<ProductCache> {
  console.time(`fetchAllProductsFromDB-${includeOutOfStock}`);
  const where: Prisma.ProductWhereInput = includeOutOfStock
    ? {}
    : { inventory_qty: { gt: 0 } };

  const products = await prisma.product.findMany({
    where,
    include: {
      images: {
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  const normalized = products.map((p) => normalizeProductMedia(p));
  const productMap: Record<string, ProductWithImages> = {};
  for (const product of normalized) {
    productMap[product.item_number] = product;
  }

  const cacheSize = Buffer.from(JSON.stringify(productMap)).length;
  console.log(`Cached ${products.length} products. Cache size: ~${(cacheSize / 1024 / 1024).toFixed(2)} MB`);
  console.timeEnd(`fetchAllProductsFromDB-${includeOutOfStock}`);
  return { products: normalized, productMap };
}

/**
 * Get all products with global caching
 * Returns both array and map for efficient lookups
 */
export const getCachedProducts = unstable_cache(
  fetchAllProductsFromDB,
  ["all-products"],
  {
    revalidate: PRODUCTS_CACHE_REVALIDATE,
    tags: [PRODUCTS_CACHE_TAG],
  }
);

/**
 * Generate sorted index for a specific locale and sort order
 * Returns array of item_numbers in sorted order
 */
async function generateSortedIndex(
  includeOutOfStock: boolean,
  locale: string,
  sort: "default" | "az" | "za"
): Promise<string[]> {
  console.time(`generateSortedIndex-${includeOutOfStock}-${locale}-${sort}`);
  const { products } = await getCachedProducts(includeOutOfStock);
  
  const localeDescField =
    locale === "fr" ? "desc_fr" : locale === "zh" ? "desc_zh" : "desc_en";

  // Create a copy for sorting
  const sorted = [...products];

  sorted.sort((a, b) => {
    if (sort === "az") {
      const aDesc = a[localeDescField] || a.item_description || "";
      const bDesc = b[localeDescField] || b.item_description || "";
      return aDesc.localeCompare(bDesc);
    } else if (sort === "za") {
      const aDesc = a[localeDescField] || a.item_description || "";
      const bDesc = b[localeDescField] || b.item_description || "";
      return bDesc.localeCompare(aDesc);
    } else {
      // default: sort by inventory desc, then description asc
      const invDiff = (b.inventory_qty || 0) - (a.inventory_qty || 0);
      if (invDiff !== 0) return invDiff;
      return (a.item_description || "").localeCompare(b.item_description || "");
    }
  });

  const sortedIndex = sorted.map((p) => p.item_number);
  const indexSize = Buffer.from(JSON.stringify(sortedIndex)).length;
  console.log(`Generated sorted index with ${sortedIndex.length} items. Index size: ~${(indexSize / 1024).toFixed(2)} KB`);
  console.timeEnd(`generateSortedIndex-${includeOutOfStock}-${locale}-${sort}`);
  return sortedIndex;
}

/**
 * Get cached sorted index for a specific combination
 * Each index is a lightweight array of item_numbers
 */
export const getCachedSortedIndex = unstable_cache(
  generateSortedIndex,
  ["sorted-index"],
  {
    revalidate: PRODUCTS_CACHE_REVALIDATE,
    tags: [PRODUCTS_CACHE_TAG],
  }
);

/**
 * Get sorted products using cached indices
 * This reconstructs the full product array from the cached index
 */
export async function getSortedProducts(
  includeOutOfStock: boolean,
  locale: string,
  sort: "default" | "az" | "za"
): Promise<ProductWithImages[]> {
  console.time(`getSortedProducts-${includeOutOfStock}-${locale}-${sort}`);
  const [{ productMap }, sortedItemNumbers] = await Promise.all([
    getCachedProducts(includeOutOfStock),
    getCachedSortedIndex(includeOutOfStock, locale, sort),
  ]);

  // Reconstruct sorted array from index using record lookup
  const sortedProducts: ProductWithImages[] = [];
  for (const itemNumber of sortedItemNumbers) {
    const product = productMap[itemNumber];
    if (product) {
      sortedProducts.push(product);
    }
  }
  console.timeEnd(`getSortedProducts-${includeOutOfStock}-${locale}-${sort}`);
  return sortedProducts;
}

/**
 * Filter products (without sorting)
 * Sorting is handled by pre-cached indices
 */
export function filterProducts(
  products: ProductWithImages[],
  options: {
    q?: string;
    category?: string;
    brand?: string;
  }
): ProductWithImages[] {
  const { q = "", category, brand } = options;

  let filtered = products;

  // Apply search filter
  if (q.trim()) {
    const searchLower = q.toLowerCase();
    filtered = filtered.filter((product) => {
      return (
        product.item_number?.toLowerCase().includes(searchLower) ||
        product.item_description?.toLowerCase().includes(searchLower) ||
        product.desc_en?.toLowerCase().includes(searchLower) ||
        product.desc_fr?.toLowerCase().includes(searchLower) ||
        product.desc_zh?.toLowerCase().includes(searchLower) ||
        product.brand_en?.toLowerCase().includes(searchLower) ||
        product.brand_fr?.toLowerCase().includes(searchLower) ||
        product.brand_zh?.toLowerCase().includes(searchLower)
      );
    });
  }

  // Apply category filter
  if (category && category !== "all") {
    filtered = filtered.filter((product) => product.category_en === category);
  }

  // Apply brand filter
  if (brand && brand !== "all") {
    filtered = filtered.filter((product) => product.brand_en === brand);
  }

  return filtered;
}

/**
 * Get filtered and sorted products using pre-cached sorted indices
 * This is now the main entry point for getting products with filters
 */
export async function getFilteredAndSortedProducts(
  includeOutOfStock: boolean,
  options: {
    q?: string;
    category?: string;
    brand?: string;
    sort?: "default" | "az" | "za";
    locale?: string;
  }
): Promise<ProductWithImages[]> {
  const { q = "", category, brand, sort = "default", locale = "en" } = options;

  // Get pre-sorted products from cache (uses sorted index)
  const sortedProducts = await getSortedProducts(includeOutOfStock, locale, sort);

  // Apply filters to the already-sorted list
  return filterProducts(sortedProducts, { q, category, brand });
}

/**
 * Paginate results in memory
 */
export function paginateProducts<T>(
  items: T[],
  page: number,
  pageSize: number
): { items: T[]; total: number } {
  const safePage = Math.max(1, page);
  const skip = (safePage - 1) * pageSize;
  const paginatedItems = items.slice(skip, skip + pageSize);

  return {
    items: paginatedItems,
    total: items.length,
  };
}

/**
 * Invalidate the products cache
 * Call this whenever products are created, updated, or deleted
 */
export function invalidateProductsCache() {
  revalidateTag(PRODUCTS_CACHE_TAG);
}
