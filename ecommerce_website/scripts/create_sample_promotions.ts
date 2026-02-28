#!/usr/bin/env tsx
/**
 * Demo script to create sample promotions for testing
 * Run with: pnpm tsx scripts/create_sample_promotions.ts
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🎉 Creating sample promotions...\n");

  // Sample 1: Order-wide percentage discount
  const promo1 = await prisma.promo.create({
    data: {
      code: "SPRING25",
      type: "PERCENT_OFF",
      value: 25,
      isActive: true,
      notes: "Spring sale! Get 25% off your entire order. Limited time offer - don't miss out!",
      minSubtotalCents: 5000, // $50 minimum
      maxDiscountCents: 10000, // $100 max discount
      startsAt: new Date(),
      endsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    },
  });
  console.log("✅ Created order-wide promo:", promo1.code);

  // Sample 2: Fixed discount for first-time customers
  const promo2 = await prisma.promo.create({
    data: {
      code: "WELCOME10",
      type: "FIXED_OFF",
      value: 1000, // $10 off
      isActive: true,
      notes: "Welcome to our store! Enjoy $10 off your first purchase. Start shopping now!",
      firstOrderOnly: true,
      minSubtotalCents: 2000, // $20 minimum
      startsAt: new Date(),
    },
  });
  console.log("✅ Created first-order promo:", promo2.code);

  // Sample 3: Product-specific promotion (get some product IDs first)
  const products = await prisma.product.findMany({
    take: 5,
    select: { item_number: true, desc_en: true },
  });

  if (products.length > 0) {
    const promo3 = await prisma.promo.create({
      data: {
        code: "FEATURED20",
        type: "PERCENT_OFF",
        value: 20,
        isActive: true,
        notes: "Featured products special! Save 20% on selected items. Great deals on quality products!",
        startsAt: new Date(),
        endsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days
        products: {
          create: products.slice(0, 3).map((p) => ({
            productId: p.item_number,
          })),
        },
      },
    });
    console.log("✅ Created product-specific promo:", promo3.code);
    console.log(
      "   Products:",
      products
        .slice(0, 3)
        .map((p) => p.item_number)
        .join(", ")
    );
  }

  // Sample 4: Limited redemption promo
  const promo4 = await prisma.promo.create({
    data: {
      code: "FLASH15",
      type: "PERCENT_OFF",
      value: 15,
      isActive: true,
      notes: "⚡ Flash sale! 15% off - only 50 redemptions available. Act fast before it's gone!",
      maxRedemptions: 50,
      maxRedemptionsPerCustomer: 1,
      startsAt: new Date(),
      endsAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days
    },
  });
  console.log("✅ Created limited redemption promo:", promo4.code);

  console.log("\n🎊 Sample promotions created successfully!");
  console.log("\n📝 Next steps:");
  console.log("1. Visit http://localhost:3000/promotions to see them");
  console.log("2. Login as admin and go to /dashboard/promotions to manage them");
  console.log("3. Try applying promo codes at checkout");
  console.log("\n💡 Promo codes created:");
  console.log("   - SPRING25 (25% off entire order, $50+ min)");
  console.log("   - WELCOME10 ($10 off first order, $20+ min)");
  console.log("   - FEATURED20 (20% off featured products)");
  console.log("   - FLASH15 (15% off, limited to 50 uses)");
}

main()
  .catch((e) => {
    console.error("❌ Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

