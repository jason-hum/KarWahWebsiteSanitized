/**
 * Reorder Test Scenario Modifier
 * 
 * Modifies test data to create different scenarios
 * 
 * Usage: npx ts-node scripts/reorder-test-scenarios.ts <scenario>
 * 
 * Available scenarios:
 *   - reset: Reset to initial state (all products available, original prices)
 *   - price-change: Change product 2 price to $25.00
 *   - out-of-stock: Set product 3 inventory to 0
 *   - mixed: Mixed scenario (price change + out of stock)
 *   - all-unavailable: Make all products unavailable
 *   - override-price: Add override price for product 1
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const scenarios = {
  async reset() {
    console.log("🔄 Resetting to initial state...");
    
    // Reset prices
    await prisma.product.update({
      where: { item_number: "REORDER-TEST-001" },
      data: { selling_price: 10.00, inventory_qty: 100 },
    });
    await prisma.product.update({
      where: { item_number: "REORDER-TEST-002" },
      data: { selling_price: 20.00, inventory_qty: 50 },
    });
    await prisma.product.update({
      where: { item_number: "REORDER-TEST-003" },
      data: { selling_price: 15.00, inventory_qty: 20 },
    });
    await prisma.product.update({
      where: { item_number: "REORDER-TEST-004" },
      data: { selling_price: 5.50, inventory_qty: 200 },
    });

    // Remove override prices
    await prisma.overridePrice.deleteMany({
      where: {
        productId: {
          in: ["REORDER-TEST-001", "REORDER-TEST-002", "REORDER-TEST-003", "REORDER-TEST-004"],
        },
      },
    });

    console.log("✅ Reset complete");
    console.log("   Product 1: $10.00, qty 100");
    console.log("   Product 2: $20.00, qty 50");
    console.log("   Product 3: $15.00, qty 20");
    console.log("   Product 4: $5.50, qty 200");
  },

  async "price-change"() {
    console.log("💰 Applying price change scenario...");
    
    await prisma.product.update({
      where: { item_number: "REORDER-TEST-002" },
      data: { selling_price: 25.00 },
    });

    console.log("✅ Product 2 price changed: $20.00 → $25.00 (+25%)");
    console.log("   Expected: Product 2 shows in 'Changed Items' section with red +25% chip");
  },

  async "out-of-stock"() {
    console.log("📦 Applying out of stock scenario...");
    
    await prisma.product.update({
      where: { item_number: "REORDER-TEST-003" },
      data: { inventory_qty: 0 },
    });

    console.log("✅ Product 3 inventory set to 0");
    console.log("   Expected: Product 3 shows in 'Unavailable Items' section with 'out_of_stock' chip");
  },

  async mixed() {
    console.log("🎭 Applying mixed scenario...");
    
    // Price increase on product 2
    await prisma.product.update({
      where: { item_number: "REORDER-TEST-002" },
      data: { selling_price: 25.00 },
    });

    // Out of stock on product 3
    await prisma.product.update({
      where: { item_number: "REORDER-TEST-003" },
      data: { inventory_qty: 0 },
    });

    // Price decrease on product 4
    await prisma.product.update({
      where: { item_number: "REORDER-TEST-004" },
      data: { selling_price: 4.00 },
    });

    console.log("✅ Mixed scenario applied:");
    console.log("   Product 1: Unchanged ($10.00)");
    console.log("   Product 2: Price +25% ($20 → $25) [Changed]");
    console.log("   Product 3: Out of stock [Unavailable]");
    console.log("   Product 4: Price -27% ($5.50 → $4.00) [Changed]");
    console.log("\n   Expected:");
    console.log("   - 1 in 'Unchanged Items'");
    console.log("   - 2 in 'Changed Items' (products 2, 4)");
    console.log("   - 1 in 'Unavailable Items' (product 3)");
  },

  async "all-unavailable"() {
    console.log("🚫 Applying all unavailable scenario...");
    
    await prisma.product.updateMany({
      where: {
        item_number: {
          in: ["REORDER-TEST-001", "REORDER-TEST-002", "REORDER-TEST-003", "REORDER-TEST-004"],
        },
      },
      data: { inventory_qty: 0 },
    });

    console.log("✅ All products set to inventory 0");
    console.log("   Expected: All items show in 'Unavailable Items' section");
    console.log("   'Add to Cart' button should be disabled");
  },

  async "override-price"() {
    console.log("🎯 Applying override price scenario...");
    
    // Find test customer
    const customer = await prisma.customer.findFirst({
      where: { name: "Test Reorder Customer" },
    });

    if (!customer) {
      throw new Error("Test customer not found. Run setup first.");
    }

    // Add override price for product 1 (normally $10, override to $8)
    await prisma.overridePrice.upsert({
      where: {
        customerId_productId: {
          customerId: customer.id,
          productId: "REORDER-TEST-001",
        },
      },
      create: {
        customerId: customer.id,
        productId: "REORDER-TEST-001",
        set_price_cents: 800, // $8.00
        valid_from: new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
        valid_to: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // +7 days
        note: "Test override price",
      },
      update: {
        set_price_cents: 800,
        valid_from: new Date(Date.now() - 24 * 60 * 60 * 1000),
        valid_to: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    console.log("✅ Override price added for Product 1:");
    console.log("   Base price: $10.00");
    console.log("   Override price: $8.00 (-20%)");
    console.log("   Valid: Yesterday to +7 days");
    console.log("\n   Expected: Product 1 shows in 'Changed Items' with green -20% chip");
  },

  async "price-group"() {
    console.log("👥 Applying price group scenario...");
    
    // Create or update price group
    await prisma.priceGroup.upsert({
      where: { code: "test_discount" },
      create: {
        code: "test_discount",
        name: "Test 10% Discount",
        percent_bp: -1000, // -10.00%
        abs_off_cents: null,
      },
      update: {
        percent_bp: -1000,
      },
    });

    // Assign to test customer
    await prisma.customer.updateMany({
      where: { name: "Test Reorder Customer" },
      data: { priceGroupCode: "test_discount" },
    });

    console.log("✅ Price group applied:");
    console.log("   Group: Test 10% Discount");
    console.log("   Discount: -10% on all products");
    console.log("\n   Expected:");
    console.log("   - All products show in 'Changed Items'");
    console.log("   - All have green -10% chips");
    console.log("   - Product 1: $10.00 → $9.00");
    console.log("   - Product 2: $20.00 → $18.00");
    console.log("   - Product 3: $15.00 → $13.50");
    console.log("   - Product 4: $5.50 → $4.95");
  },
};

async function main() {
  const scenario = process.argv[2];

  if (!scenario) {
    console.log("\n📝 Available scenarios:\n");
    Object.keys(scenarios).forEach((name) => {
      console.log(`   • ${name}`);
    });
    console.log("\n Usage: npx ts-node scripts/reorder-test-scenarios.ts <scenario>\n");
    process.exit(0);
  }

  if (!(scenario in scenarios)) {
    console.error(`❌ Unknown scenario: ${scenario}`);
    console.log("\nAvailable scenarios:", Object.keys(scenarios).join(", "));
    process.exit(1);
  }

  console.log("\n" + "=".repeat(60));
  await scenarios[scenario as keyof typeof scenarios]();
  console.log("=".repeat(60) + "\n");
  console.log("🎬 Scenario applied! Now test in the UI:");
  console.log("   1. Login as reorder-test@example.com");
  console.log("   2. Navigate to /orders");
  console.log("   3. Click 'Reorder' on the test order");
  console.log("   4. Verify the expected behavior\n");
}

main()
  .catch((e) => {
    console.error("❌ Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

