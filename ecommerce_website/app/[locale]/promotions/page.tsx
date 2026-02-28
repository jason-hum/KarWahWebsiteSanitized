import { getAuth } from "@/lib/auth/auth";
import { getActivePromotionsForCustomer } from "@/lib/promotions";
import { prisma } from "@/lib/prisma";
import { normalizeProductMedia } from "@/lib/products";
import PromotionsClient from "./PromotionsClient";

export const dynamic = "force-dynamic";

export default async function PromotionsPage() {
  const auth = await getAuth();

  // Get customer's price group if they have one
  let priceGroupCode: string | null = null;
  if (auth?.customerId) {
    const customer = await prisma.customer.findUnique({
      where: { id: auth.customerId },
      select: {
        priceGroup: {
          select: {
            code: true,
          },
        },
      },
    });
    priceGroupCode = customer?.priceGroup?.code || null;
  }

  // Get active promotions filtered by customer eligibility
  const activePromos = await getActivePromotionsForCustomer(
    auth?.customerId || null,
    priceGroupCode
  );

  // Transform promotions to include product data
  const transformedPromos = await Promise.all(
    activePromos.map(async (promo) => {
      const hasProductRestrictions = promo.products && promo.products.length > 0;

      if (!hasProductRestrictions) {
        return {
          id: promo.id,
          code: promo.code,
          type: promo.type,
          value: promo.value,
          notes: promo.notes,
          startsAt: promo.startsAt, // Already ISO string from cache
          endsAt: promo.endsAt, // Already ISO string from cache
          minSubtotalCents: promo.minSubtotalCents,
          maxDiscountCents: promo.maxDiscountCents,
          firstOrderOnly: promo.firstOrderOnly,
          hasProductRestrictions: false,
          products: [],
          redemptionCount: promo.redemptionCount,
          maxRedemptions: promo.maxRedemptions,
        };
      }

      // Fetch full product data for product-specific promos
      const productIds = promo.products.map((p) => p.productId);
      const products = await prisma.product.findMany({
        where: {
          item_number: { in: productIds },
        },
        include: {
          images: {
            where: { sortOrder: 0 },
            take: 1,
          },
        },
      });

      const productsMap = new Map(
        products.map((p) => [p.item_number, normalizeProductMedia(p)])
      );

      return {
        id: promo.id,
        code: promo.code,
        type: promo.type,
        value: promo.value,
        notes: promo.notes,
        startsAt: promo.startsAt, // Already ISO string from cache
        endsAt: promo.endsAt, // Already ISO string from cache
        minSubtotalCents: promo.minSubtotalCents,
        maxDiscountCents: promo.maxDiscountCents,
        firstOrderOnly: promo.firstOrderOnly,
        hasProductRestrictions: true,
        products: promo.products.map((pp) => {
          const product = productsMap.get(pp.productId);
          if (!product) return null;

          return {
            item_number: product.item_number,
            item_description: product.item_description,
            desc_en: product.desc_en,
            desc_fr: product.desc_fr,
            desc_zh: product.desc_zh,
            selling_price: product.selling_price.toString(),
            thumb_url: product.thumb_url,
            photo_file: product.photo_file,
            brand_en: product.brand_en,
            brand_fr: product.brand_fr,
            brand_zh: product.brand_zh,
            pkg_size_en: product.pkg_size_en,
            pkg_size_fr: product.pkg_size_fr,
            pkg_size_zh: product.pkg_size_zh,
            images: product.images,
            fixedPriceCents: pp.fixedPriceCents,
          };
        }).filter((item): item is Exclude<typeof item, null> => item !== null)
        .map((product) => ({
          ...product,
          desc_en: product.desc_en || undefined,
          desc_fr: product.desc_fr || undefined,
          desc_zh: product.desc_zh || undefined,
          photo_file: product.photo_file || undefined,
          brand_en: product.brand_en || undefined,
          brand_fr: product.brand_fr || undefined,
          brand_zh: product.brand_zh || undefined,
          pkg_size_en: product.pkg_size_en || undefined,
          pkg_size_fr: product.pkg_size_fr || undefined,
          pkg_size_zh: product.pkg_size_zh || undefined,
        })),
        redemptionCount: promo.redemptionCount,
        maxRedemptions: promo.maxRedemptions,
      };
    })
  );

  return (
    <PromotionsClient
      promotions={transformedPromos}
      isAuthenticated={!!auth}
      userRole={auth?.role || "GUEST"}
    />
  );
}
