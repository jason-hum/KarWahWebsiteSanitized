// lib/serialize.ts
import type { Product, ProductImage } from "@prisma/client";
import { Prisma } from "@prisma/client";
import type { FixedPricePromoMap } from "@/lib/promotions";

type DecimalLike = Prisma.Decimal | number | string | null | undefined;
const ds = (x: DecimalLike): string | null => {
  if (x == null) return null;
  if (x instanceof Prisma.Decimal) return x.toFixed(2);
  return Number(x).toFixed(2);
}

const iso = (t: Date | string): string =>
  typeof t === "string" ? t : t.toISOString();

export type ProductImageClient = {
  id: string;
  publicUrl: string;
  alt: string | null;
  sortOrder: number;
  width: number | null;
  height: number | null;
};

export type ProductClient = {
  item_number: string;
  item_description: string;
  inventory_qty: number | null;
  stocking_unit: string | null;
  selling_unit: string | null;
  alt_selling_unit: string | null;
  selling_price: string | null;
  alt_selling_price: string | null;
  alt_factor: string | null;
  desc_en: string | null;
  desc_fr: string | null;
  desc_zh: string | null;
  category_num: string | null;
  category_en: string | null;
  category_fr: string | null;
  category_zh: string | null;
  main_en: string | null;
  detail_en: string | null;
  brand_en: string | null;
  pkg_size_en: string | null;
  main_fr: string | null;
  detail_fr: string | null;
  brand_fr: string | null;
  pkg_size_fr: string | null;
  main_zh: string | null;
  detail_zh: string | null;
  brand_zh: string | null;
  pkg_size_zh: string | null;
  photo_file: string | null;
  tax_status: string | null;
  thumb_url: string;
  images: ProductImageClient[];
  created_at: string;
  updated_at: string;
  // Promotion fields
  promo_price: string | null; // Fixed promo price (if applicable)
  promo_code: string | null; // Promo code that applies
  has_promo: boolean; // Whether product has active promo
};

type ProductWithImages = Product & {
  images?: ProductImage[];
};

export function serializeProduct(
  p: ProductWithImages,
  promoMap?: FixedPricePromoMap
): ProductClient {
  // Safe fallback: prefer first DB image, then legacy thumb_url, then fallback
  const primaryImageUrl = p.images?.[0]?.publicUrl || p.thumb_url || "/thumbs/no_image_found.webp";
  
  // Calculate promo pricing if map is provided
  let promoPrice: string | null = null;
  let promoCode: string | null = null;
  let hasPromo = false;

  if (promoMap) {
    const promoInfo = promoMap.get(p.item_number);
    if (promoInfo) {
      const regularPriceCents = Math.round(Number(p.selling_price) * 100);
      const { fixedPriceCents, promoCode: code } = promoInfo;
      
      // Only apply if it's actually a discount
      if (fixedPriceCents < regularPriceCents) {
        promoPrice = (fixedPriceCents / 100).toFixed(2);
        promoCode = code;
        hasPromo = true;
      }
    }
  }
  
  return {
    item_number: p.item_number,
    item_description: p.item_description,
    inventory_qty: p.inventory_qty,
    stocking_unit: p.stocking_unit,
    selling_unit: p.selling_unit,
    alt_selling_unit: p.alt_selling_unit,
    selling_price: ds(p.selling_price),
    alt_selling_price: ds(p.alt_selling_price),
    alt_factor: ds(p.alt_factor),
    desc_en: p.desc_en,
    desc_fr: p.desc_fr,
    desc_zh: p.desc_zh,
    category_num: p.category_num,
    category_en: p.category_en,
    category_fr: p.category_fr,
    category_zh: p.category_zh,
    main_en: p.main_en,
    detail_en: p.detail_en,
    brand_en: p.brand_en,
    pkg_size_en: p.pkg_size_en,
    main_fr: p.main_fr,
    detail_fr: p.detail_fr,
    brand_fr: p.brand_fr,
    pkg_size_fr: p.pkg_size_fr,
    main_zh: p.main_zh,
    detail_zh: p.detail_zh,
    brand_zh: p.brand_zh,
    pkg_size_zh: p.pkg_size_zh,
    photo_file: p.photo_file,
    tax_status: p.tax_status,
    thumb_url: primaryImageUrl, // Use primary image or fallback
    images: (p.images || []).map(img => ({
      id: img.id,
      publicUrl: img.publicUrl,
      alt: img.alt,
      sortOrder: img.sortOrder,
      width: img.width,
      height: img.height,
    })),
    created_at: iso(p.createdAt),
    updated_at: iso(p.updatedAt),
    promo_price: promoPrice,
    promo_code: promoCode,
    has_promo: hasPromo,
  };
}

export const serializeProducts = (
  arr: ProductWithImages[],
  promoMap?: FixedPricePromoMap
) => arr.map((p) => serializeProduct(p, promoMap));
