/**
 * Reorder API Test Runner
 * 
 * Automated tests for reorder API endpoints
 * 
 * Prerequisites:
 * 1. Run: npx ts-node scripts/reorder-test-setup.ts
 * 2. Have dev server running: pnpm dev
 * 
 * Usage: npx ts-node scripts/reorder-test-runner.ts
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

// ANSI color codes for pretty output
const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
};

function log(message: string, color: keyof typeof colors = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  duration?: number;
}

const results: TestResult[] = [];

async function runTest(
  name: string,
  testFn: () => Promise<void>
): Promise<void> {
  const start = Date.now();
  try {
    await testFn();
    const duration = Date.now() - start;
    results.push({ name, passed: true, duration });
    log(`✅ ${name} (${duration}ms)`, "green");
  } catch (error) {
    const duration = Date.now() - start;
    const errorMsg = error instanceof Error ? error.message : String(error);
    results.push({ name, passed: false, error: errorMsg, duration });
    log(`❌ ${name} (${duration}ms)`, "red");
    log(`   Error: ${errorMsg}`, "red");
  }
}

async function main() {
  log("\n🧪 Reorder API Test Runner\n", "cyan");
  log("=".repeat(60), "cyan");

  // Find test order
  log("\n📋 Finding test data...", "blue");
  const user = await prisma.user.findFirst({
    where: { email: "reorder-test@example.com" },
    include: { customer: true },
  });

  if (!user || !user.customer) {
    log("❌ Test data not found. Run: npx ts-node scripts/reorder-test-setup.ts", "red");
    process.exit(1);
  }

  const order = await prisma.order.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  if (!order) {
    log("❌ No test order found", "red");
    process.exit(1);
  }

  log(`✓ Found user: ${user.email}`, "green");
  log(`✓ Found order: ${order.id}`, "green");
  log(`✓ Order items: ${await prisma.orderItem.count({ where: { orderId: order.id } })}`, "green");

  // Create a session for testing (simplified - in real tests you'd login)
  log("\n🔐 Note: These tests require a valid session cookie", "yellow");
  log("   Run manual tests through the UI or use authenticated fetch\n", "yellow");

  // Test 1: Preview endpoint with valid order
  await runTest("Preview endpoint returns valid response", async () => {
    const response = await fetch(`${API_BASE}/api/reorder/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: order.id }),
    });

    if (response.status === 401) {
      throw new Error("Unauthorized - requires session cookie (expected in API tests)");
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Preview failed: ${JSON.stringify(error)}`);
    }

    const data = await response.json();
    
    if (!data.orderId) {
      throw new Error("Missing orderId in response");
    }

    if (!Array.isArray(data.lines)) {
      throw new Error("Missing lines array in response");
    }

    if (data.lines.length === 0) {
      throw new Error("Expected at least one line in preview");
    }

    // Validate line structure
    const line = data.lines[0];
    const requiredFields = [
      "productId",
      "qty",
      "status",
      "reasons",
      "historicalUnitPrice",
      "currentUnitPrice",
      "name",
      "currentUom",
      "historicalSkuLabel",
    ];

    for (const field of requiredFields) {
      if (!(field in line)) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    // Validate status enum
    const validStatuses = ["unchanged", "changed", "unavailable"];
    if (!validStatuses.includes(line.status)) {
      throw new Error(`Invalid status: ${line.status}`);
    }
  });

  // Test 2: Preview with invalid order ID
  await runTest("Preview rejects invalid order ID", async () => {
    const response = await fetch(`${API_BASE}/api/reorder/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: "invalid-id" }),
    });

    // Should return 401 (unauthorized) or 404 (not found)
    if (response.ok) {
      throw new Error("Should have rejected invalid order ID");
    }
  });

  // Test 3: Preview with missing orderId
  await runTest("Preview validates request body", async () => {
    const response = await fetch(`${API_BASE}/api/reorder/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    if (response.ok) {
      throw new Error("Should have rejected missing orderId");
    }

    const data = await response.json();
    if (!data.error) {
      throw new Error("Should have returned error message");
    }
  });

  // Test 4: Commit endpoint validation
  await runTest("Commit validates request body", async () => {
    const response = await fetch(`${API_BASE}/api/reorder/commit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: order.id }), // Missing acceptedProductIds
    });

    if (response.ok) {
      throw new Error("Should have rejected missing acceptedProductIds");
    }
  });

  // Test 5: Commit with empty product list
  await runTest("Commit rejects empty product list", async () => {
    const response = await fetch(`${API_BASE}/api/reorder/commit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: order.id,
        acceptedProductIds: [],
        mode: "merge",
      }),
    });

    // Should return 400 or 401
    if (response.ok) {
      throw new Error("Should have rejected empty product list");
    }
  });

  // Test 6: Database integrity checks
  await runTest("Products exist in database", async () => {
    const count = await prisma.product.count({
      where: {
        item_number: {
          in: ["REORDER-TEST-001", "REORDER-TEST-002", "REORDER-TEST-003", "REORDER-TEST-004"],
        },
      },
    });

    if (count < 4) {
      throw new Error(`Expected 4 test products, found ${count}`);
    }
  });

  await runTest("Order items have valid product references", async () => {
    const items = await prisma.orderItem.findMany({
      where: { orderId: order.id },
      include: { product: true },
    });

    for (const item of items) {
      if (!item.product) {
        throw new Error(`OrderItem ${item.id} has missing product: ${item.productId}`);
      }
    }
  });

  await runTest("Customer has correct associations", async () => {
    const customer = await prisma.customer.findUnique({
      where: { id: user.customerId! },
      include: { users: true, orders: true },
    });

    if (!customer) {
      throw new Error("Customer not found");
    }

    if (customer.users.length === 0) {
      throw new Error("Customer has no associated users");
    }

    if (customer.orders.length === 0) {
      throw new Error("Customer has no orders");
    }
  });

  // Print summary
  log("\n" + "=".repeat(60), "cyan");
  log("📊 Test Results Summary\n", "cyan");

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  const total = results.length;

  log(`Total: ${total} | Passed: ${passed} | Failed: ${failed}`, "blue");

  if (failed > 0) {
    log("\n❌ Failed Tests:", "red");
    results
      .filter((r) => !r.passed)
      .forEach((r) => {
        log(`   • ${r.name}`, "red");
        log(`     ${r.error}`, "red");
      });
  }

  const avgDuration = results.reduce((sum, r) => sum + (r.duration || 0), 0) / total;
  log(`\n⏱️  Average test duration: ${avgDuration.toFixed(0)}ms`, "blue");

  log("\n" + "=".repeat(60), "cyan");

  if (failed > 0) {
    log("\n⚠️  Some tests failed. See errors above.", "yellow");
    process.exit(1);
  } else {
    log("\n✨ All tests passed!", "green");
  }
}

main()
  .catch((e) => {
    log("\n❌ Test runner error:", "red");
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

