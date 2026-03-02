import { cache } from "react";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getPublicUrl } from "@/lib/supabase.public";
import type { Prisma } from "@prisma/client";
import {
  getFilteredAndSortedProducts,
  paginateProducts,
} from "./cache";

export type ProductSort = "default" | "az" | "za";

type GetProductListOpts = {
  q?: string;
  category?: string;
  brand?: string;
  sort?: ProductSort;
  page?: number;
  pageSize?: number;
  locale?: string;
  includeOutOfStock?: boolean;
};

export { invalidateProductsCache, getCachedProducts } from "./cache";

const LEGACY_STORAGE_BUCKET = "product-images";

type ProductImageLike = {
  publicUrl: string;
  storageKey: string;
};

type ProductMediaLike = {
  item_number: string;
  thumb_url?: string | null;
  images?: ProductImageLike[] | null;
};

const isLegacyStorageUrl = (value: string | null | undefined): boolean => {
  if (!value) return false;
  return value.includes(`/${LEGACY_STORAGE_BUCKET}/`);
};

const normalizePublicUrl = (publicUrl: string, storageKey: string): string => {
  if (!isLegacyStorageUrl(publicUrl)) return publicUrl;
  return getPublicUrl(env.STORAGE_BUCKET, storageKey);
};

const normalizeThumbUrl = (
  thumbUrl: string | null | undefined,
  itemNumber: string
): string | null | undefined => {
  if (!thumbUrl) return thumbUrl;
  if (!isLegacyStorageUrl(thumbUrl)) return thumbUrl;
  return getPublicUrl(
    env.STORAGE_BUCKET,
    `products/${itemNumber}/thumbs/0.webp`
  );
};

export const normalizeProductMedia = <T extends ProductMediaLike>(product: T): T => {
  const images = product.images
    ? product.images.map((image) => ({
        ...image,
        publicUrl: normalizePublicUrl(image.publicUrl, image.storageKey),
      }))
    : product.images;
  const thumb_url = normalizeThumbUrl(product.thumb_url, product.item_number);
  return {
    ...product,
    images,
    thumb_url,
  };
};

/**
 * Get product list with metadata (count, items)
 * Now uses pre-cached sorted indices for instant locale-aware sorting
 */
export const getProductListWithMeta = cache(
  async ({
    q = "",
    category,
    brand,
    sort = "default",
    page = 1,
    pageSize = 20,
    locale = "en",
    includeOutOfStock = false,
  }: GetProductListOpts) => {
    // Get filtered and sorted products using pre-cached indices
    const filtered = await getFilteredAndSortedProducts(includeOutOfStock, {
      q,
      category,
      brand,
      sort,
      locale,
    });

    // Paginate results
    const safePage = Math.max(1, Number.isFinite(page) ? page : 1);
    const safePageSize = Math.max(1, Math.min(pageSize, 60));

    return paginateProducts(filtered, safePage, safePageSize);
  }
);

export async function getProductList(
  q: string,
  category?: string,
  brand?: string
) {
  const { items } = await getProductListWithMeta({ q, category, brand });
  return items;
}

export async function getProduct(item_number: string) {
  const product = await prisma.product.findUnique({
    where: { item_number: item_number },
    include: {
      images: {
        orderBy: { sortOrder: "asc" },
      },
    },
  });
  return product ? normalizeProductMedia(product) : product;
}

export async function getCategories() {
  const categories = await prisma.product.findMany({
    where: {
      inventory_qty: { gt: 0 },
      category_en: { not: null },
    },
    select: {
      category_en: true,
      category_fr: true,
      category_zh: true,
      category_num: true,
    },
    distinct: ["category_en"],
  });

  return categories
    .filter((cat) => cat.category_en)
    .sort((a, b) => a.category_en!.localeCompare(b.category_en!));
}

export async function getCategoriesWithNumbers() {
  const categories = await prisma.product.findMany({
    where: {
      inventory_qty: { gt: 0 },
      category_en: { not: null },
      category_num: { not: null },
    },
    select: {
      category_en: true,
      category_fr: true,
      category_zh: true,
      category_num: true,
    },
    distinct: ["category_en"],
  });

  return categories
    .filter((cat) => cat.category_en)
    .sort((a, b) => {
      const aNum = Number.parseInt(a.category_num ?? "", 10);
      const bNum = Number.parseInt(b.category_num ?? "", 10);
      const aSort = Number.isFinite(aNum) ? aNum : Number.MAX_SAFE_INTEGER;
      const bSort = Number.isFinite(bNum) ? bNum : Number.MAX_SAFE_INTEGER;
      if (aSort !== bSort) {
        return aSort - bSort;
      }
      return a.category_en!.localeCompare(b.category_en!);
    });
}

export async function getBrands() {
  const brands = await prisma.product.findMany({
    where: {
      inventory_qty: { gt: 0 },
      brand_en: { not: null },
    },
    select: {
      brand_en: true,
      brand_fr: true,
      brand_zh: true,
    },
    distinct: ["brand_en"],
  });

  return brands
    .filter((brand) => brand.brand_en)
    .sort((a, b) => a.brand_en!.localeCompare(b.brand_en!));
}

export async function getCategoryBrandPairs() {
  const pairs = await prisma.product.findMany({
    where: {
      inventory_qty: { gt: 0 },
      category_en: { not: null },
      brand_en: { not: null },
    },
    select: {
      category_en: true,
      brand_en: true,
    },
    distinct: ["category_en", "brand_en"],
  });

  return pairs.filter((pair) => pair.category_en && pair.brand_en) as Array<{
    category_en: string;
    brand_en: string;
  }>;
}

export async function getSavedProductsForUser(userId: string) {
  const favorites = await prisma.favorite.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: {
          images: {
            orderBy: { sortOrder: "asc" },
          },
        },
      },
    },
  });

  return favorites
    .map((favorite) => favorite.product)
    .filter(Boolean)
    .map((product) => normalizeProductMedia(product));
}

const productsApi = {
  getProductListWithMeta,
  getProductList,
  getProduct,
  getCategories,
  getCategoriesWithNumbers,
  getBrands,
  getSavedProductsForUser,
};

export default productsApi;
