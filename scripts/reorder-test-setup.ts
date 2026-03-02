/**
 * Reorder Test Data Setup Script
 * 
 * Creates test data for reorder feature testing:
 * - Test buyer user with customer
 * - Test products with various states
 * - Test orders with different scenarios
 * 
 * Usage: npx ts-node scripts/reorder-test-setup.ts
 */

import { PrismaClient } from "@prisma/client";
import * as argon2 from "argon2";

const prisma = new PrismaClient();

async function main() {
  console.log("🚀 Starting reorder test data setup...\n");

  // 1. Create or find test customer
  console.log("1️⃣  Creating test customer...");
  let customer = await prisma.customer.findFirst({
    where: { name: "Test Reorder Customer" },
  });

  if (!customer) {
    customer = await prisma.customer.create({
      data: {
        name: "Test Reorder Customer",
        address: "123 Test Street, Test City",
        priceGroupCode: null,
        percent_bp: null,
        absolute_off_cents: null,
        creditLimitCents: 100000,
        netDays: 30,
      },
    });
    console.log(`   ✅ Created customer: ${customer.id}`);
  } else {
    console.log(`   ℹ️  Using existing customer: ${customer.id}`);
  }

  // 2. Create or find test user
  console.log("\n2️⃣  Creating test buyer user...");
  let user = await prisma.user.findFirst({
    where: { email: "reorder-test@example.com" },
  });

  if (!user) {
    const passwordHash = await argon2.hash("TestPassword123!");
    user = await prisma.user.create({
      data: {
        email: "reorder-test@example.com",
        passwordHash,
        name: "Reorder Test User",
        role: "BUYER",
        customerId: customer.id,
        isEmailVerified: true,
      },
    });
    console.log(`   ✅ Created user: ${user.id}`);
    console.log(`   📧 Email: reorder-test@example.com`);
    console.log(`   🔑 Password: TestPassword123!`);
  } else {
    console.log(`   ℹ️  Using existing user: ${user.id}`);
  }

  // 3. Create test products
  console.log("\n3️⃣  Creating test products...");
  
  const products = [
    {
      item_number: "REORDER-TEST-001",
      item_description: "Test Product 1 - Unchanged",
      desc_en: "Test Product 1 - Unchanged",
      desc_fr: "Produit Test 1",
      desc_zh: "测试产品 1",
      inventory_qty: 100,
      selling_price: 10.00, // $10.00
      selling_unit: "EA",
      stocking_unit: "EA",
    },
    {
      item_number: "REORDER-TEST-002",
      item_description: "Test Product 2 - Price Will Change",
      desc_en: "Test Product 2 - Price Will Change",
      desc_fr: "Produit Test 2",
      desc_zh: "测试产品 2",
      inventory_qty: 50,
      selling_price: 20.00, // Will be changed to $25.00
      selling_unit: "CS",
      stocking_unit: "CS",
    },
    {
      item_number: "REORDER-TEST-003",
      item_description: "Test Product 3 - Will Be Out of Stock",
      desc_en: "Test Product 3 - Will Be Out of Stock",
      desc_fr: "Produit Test 3",
      desc_zh: "测试产品 3",
      inventory_qty: 20, // Will be set to 0
      selling_price: 15.00,
      selling_unit: "EA",
      stocking_unit: "EA",
    },
    {
      item_number: "REORDER-TEST-004",
      item_description: "Test Product 4 - Available",
      desc_en: "Test Product 4 - Available",
      desc_fr: "Produit Test 4",
      desc_zh: "测试产品 4",
      inventory_qty: 200,
      selling_price: 5.50,
      selling_unit: "EA",
      stocking_unit: "EA",
    },
  ];

  for (const productData of products) {
    const existing = await prisma.product.findUnique({
      where: { item_number: productData.item_number },
    });

    if (!existing) {
      await prisma.product.create({ data: productData });
      console.log(`   ✅ Created product: ${productData.item_number}`);
    } else {
      console.log(`   ℹ️  Product exists: ${productData.item_number}`);
    }
  }

  // 4. Create test order
  console.log("\n4️⃣  Creating test order...");
  
  // Delete old test orders first
  await prisma.orderItem.deleteMany({
    where: {
      order: {
        userId: user.id,
        contactName: "Test Reorder User",
      },
    },
  });
  await prisma.order.deleteMany({
    where: {
      userId: user.id,
      contactName: "Test Reorder User",
    },
  });

  const order = await prisma.order.create({
    data: {
      userId: user.id,
      customerId: customer.id,
      status: "FULFILLED",
      currency: "CAD",
      subtotal: 10250, // $102.50
      tax: 1538, // $15.38 (15% tax)
      total: 11788, // $117.88
      discount: 0,
      paymentMethod: "COD",
      contactName: "Test Reorder User",
      contactPhone: "555-0123",
      contactEmail: "reorder-test@example.com",
      billingAddress: "123 Test Street, Test City",
      notes: "Test order for reorder feature",
      items: {
        create: [
          {
            productId: "REORDER-TEST-001",
            qty: 2,
            unitPrice: 1000, // $10.00
            sku: "REORDER-TEST-001",
            name_en: "Test Product 1 - Unchanged",
            name_fr: "Produit Test 1",
            name_zh: "测试产品 1",
          },
          {
            productId: "REORDER-TEST-002",
            qty: 3,
            unitPrice: 2000, // $20.00 (will change to $25.00)
            sku: "REORDER-TEST-002",
            name_en: "Test Product 2 - Price Will Change",
            name_fr: "Produit Test 2",
            name_zh: "测试产品 2",
          },
          {
            productId: "REORDER-TEST-003",
            qty: 1,
            unitPrice: 1500, // $15.00 (will be out of stock)
            sku: "REORDER-TEST-003",
            name_en: "Test Product 3 - Will Be Out of Stock",
            name_fr: "Produit Test 3",
            name_zh: "测试产品 3",
          },
          {
            productId: "REORDER-TEST-004",
            qty: 5,
            unitPrice: 550, // $5.50
            sku: "REORDER-TEST-004",
            name_en: "Test Product 4 - Available",
            name_fr: "Produit Test 4",
            name_zh: "测试产品 4",
          },
        ],
      },
    },
    include: {
      items: true,
    },
  });

  console.log(`   ✅ Created order: ${order.id}`);
  console.log(`   📦 Items: ${order.items.length}`);
  console.log(`   💰 Total: $${(order.total / 100).toFixed(2)}`);

  // 5. Summary
  console.log("\n" + "=".repeat(60));
  console.log("✨ Test data setup complete!\n");
  console.log("📋 Summary:");
  console.log(`   Customer ID: ${customer.id}`);
  console.log(`   User ID: ${user.id}`);
  console.log(`   Order ID: ${order.id}`);
  console.log("\n🔐 Login Credentials:");
  console.log(`   Email: reorder-test@example.com`);
  console.log(`   Password: TestPassword123!`);
  console.log("\n📝 Next Steps:");
  console.log("   1. Login with the credentials above");
  console.log("   2. Navigate to /orders page");
  console.log("   3. Click 'Reorder' on the test order");
  console.log("   4. Run test scenarios (see REORDER_TESTING_GUIDE.md)");
  console.log("\n🧪 To modify test scenarios:");
  console.log("   - Change product 2 price: UPDATE Product SET selling_price = 25.00 WHERE item_number = 'REORDER-TEST-002'");
  console.log("   - Make product 3 unavailable: UPDATE Product SET inventory_qty = 0 WHERE item_number = 'REORDER-TEST-003'");
  console.log("=".repeat(60) + "\n");
}

main()
  .catch((e) => {
    console.error("❌ Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

