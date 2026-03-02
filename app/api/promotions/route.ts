import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth/auth";
import { normalizeProductMedia } from "@/lib/products";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

type PromoWithRelations = Prisma.PromoGetPayload<{
  include: {
    products: {
      include: {
        product: {
          include: {
            images: true;
          };
        };
      };
    };
    redemptions: true;
  };
}>;

export async function GET() {
  try {
    const auth = await getAuth();
    const now = new Date();

    // Fetch active promotions that haven't expired
    const promos = await prisma.promo.findMany({
      where: {
        isActive: true,
        AND: [
          {
            OR: [
              { startsAt: null },
              { startsAt: { lte: now } }
            ],
          },
          {
            OR: [
              { endsAt: null },
              { endsAt: { gte: now } }
            ],
          },
        ],
      },
      include: {
        products: {
          include: {
            product: {
              include: {
                images: {
                  where: { sortOrder: 0 },
                  take: 1,
                },
              },
            },
          },
        },
        redemptions: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Filter promotions based on user permissions
    const filteredPromos = promos.filter((promo: PromoWithRelations) => {
      // If promo has customer restrictions, check them
      if (promo.allowedCustomerId) {
        if (!auth?.customerId || auth.customerId !== promo.allowedCustomerId) {
          return false;
        }
      }

      // If promo has price group restrictions, check them
      if (promo.allowedPriceGroupCode) {
        // For now, we'll just skip price group filtering without customer data
        // This would need customer.priceGroupCode check
        return false;
      }

      // Check if promo is for first order only
      if (promo.firstOrderOnly && auth) {
        // We'll need to check if user has previous orders
        // For now, include it and let the checkout validate
      }

      // Check max redemptions
      if (promo.maxRedemptions && promo.redemptions.length >= promo.maxRedemptions) {
        return false;
      }

      // Check max redemptions per customer (would need more complex query)
      // For simplicity, we'll include it for now

      return true;
    });

    // Transform promos to include relevant data
    type PromoProductEntry = PromoWithRelations["products"][number] & {
      fixedPriceCents?: number | null;
    };
    const transformedPromos = filteredPromos.map((promo: PromoWithRelations) => {
      const hasProductRestrictions = promo.products && promo.products.length > 0;
      
      return {
        id: promo.id,
        code: promo.code,
        type: promo.type,
        value: promo.value,
        notes: promo.notes,
        startsAt: promo.startsAt ? promo.startsAt.toISOString() : null,
        endsAt: promo.endsAt ? promo.endsAt.toISOString() : null,
        minSubtotalCents: promo.minSubtotalCents,
        maxDiscountCents: promo.maxDiscountCents,
        firstOrderOnly: promo.firstOrderOnly,
        hasProductRestrictions,
        products: hasProductRestrictions
          ? promo.products.map((pp) => {
              const product = normalizeProductMedia(pp.product);
              const promoProduct = pp as PromoProductEntry;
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
                fixedPriceCents: promoProduct.fixedPriceCents ?? null,
              };
            })
          : [],
        redemptionCount: promo.redemptions.length,
        maxRedemptions: promo.maxRedemptions,
      };
    });

    return NextResponse.json({
      promotions: transformedPromos,
      isAuthenticated: !!auth,
      userRole: auth?.role || "GUEST",
    });
  } catch (error) {
    console.error("Error fetching promotions:", error);
    return NextResponse.json(
      { error: "Failed to fetch promotions" },
      { status: 500 }
    );
  }
}
