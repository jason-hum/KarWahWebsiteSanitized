#!/bin/bash

# Reorder Feature - Complete Test Suite Runner
# 
# This script runs all test scenarios for the reorder feature
# 
# Prerequisites:
# 1. Dev server running: pnpm dev
# 2. Test data created: pnpm exec ts-node scripts/reorder-test-setup.ts
#
# Usage: ./scripts/run-all-reorder-tests.sh

set -e

BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}🧪 Reorder Feature - Test Suite${NC}"
echo -e "${BLUE}========================================${NC}\n"

# Function to run a scenario
run_scenario() {
    local scenario=$1
    local description=$2
    
    echo -e "${YELLOW}▶ Running scenario: ${scenario}${NC}"
    echo -e "  ${description}"
    
    pnpm exec ts-node scripts/reorder-test-scenarios.ts "$scenario"
    
    echo -e "\n${GREEN}✓ Scenario applied${NC}"
    echo -e "${YELLOW}⏸  Please test in UI, then press Enter to continue...${NC}"
    read -r
    echo ""
}

# Check if test data exists
echo -e "${BLUE}1. Checking test data...${NC}"
if pnpm exec ts-node -e "
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
prisma.user.findFirst({ where: { email: 'reorder-test@example.com' } })
  .then(user => { if (!user) process.exit(1); })
  .finally(() => prisma.\$disconnect());
" 2>/dev/null; then
    echo -e "${GREEN}✓ Test data found${NC}\n"
else
    echo -e "${RED}✗ Test data not found${NC}"
    echo -e "${YELLOW}  Running setup...${NC}"
    pnpm exec ts-node scripts/reorder-test-setup.ts
    echo ""
fi

# Login instructions
echo -e "${BLUE}2. Login Instructions${NC}"
echo -e "   Email: ${GREEN}reorder-test@example.com${NC}"
echo -e "   Password: ${GREEN}TestPassword123!${NC}"
echo -e "   Navigate to: ${GREEN}/orders${NC}\n"
echo -e "${YELLOW}Press Enter once you're logged in and on the orders page...${NC}"
read -r

# Test Scenario 1: Reset (baseline)
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}Test Scenario 1: Baseline (All Unchanged)${NC}"
echo -e "${BLUE}========================================${NC}\n"
run_scenario "reset" "All products available at original prices"
echo -e "${GREEN}✓ Expected: All 4 items in 'Unchanged Items' section${NC}\n"

# Test Scenario 2: Price Change
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}Test Scenario 2: Price Change${NC}"
echo -e "${BLUE}========================================${NC}\n"
run_scenario "price-change" "Product 2 price increased by 25%"
echo -e "${GREEN}✓ Expected: Product 2 in 'Changed Items' with +25% chip${NC}\n"

# Test Scenario 3: Out of Stock
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}Test Scenario 3: Out of Stock${NC}"
echo -e "${BLUE}========================================${NC}\n"
run_scenario "reset" "Reset first"
run_scenario "out-of-stock" "Product 3 out of stock"
echo -e "${GREEN}✓ Expected: Product 3 in 'Unavailable Items' section${NC}\n"

# Test Scenario 4: Mixed
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}Test Scenario 4: Mixed (Changed + Unavailable)${NC}"
echo -e "${BLUE}========================================${NC}\n"
run_scenario "reset" "Reset first"
run_scenario "mixed" "Price changes and out of stock"
echo -e "${GREEN}✓ Expected:${NC}"
echo -e "   - 1 in 'Unchanged Items' (Product 1)"
echo -e "   - 2 in 'Changed Items' (Products 2, 4)"
echo -e "   - 1 in 'Unavailable Items' (Product 3)\n"

# Test Scenario 5: All Unavailable
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}Test Scenario 5: All Unavailable${NC}"
echo -e "${BLUE}========================================${NC}\n"
run_scenario "all-unavailable" "All products out of stock"
echo -e "${GREEN}✓ Expected: All items unavailable, 'Add to Cart' disabled${NC}\n"

# Test Scenario 6: Override Price
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}Test Scenario 6: Override Price${NC}"
echo -e "${BLUE}========================================${NC}\n"
run_scenario "reset" "Reset first"
run_scenario "override-price" "Product 1 has override price"
echo -e "${GREEN}✓ Expected: Product 1 in 'Changed Items' with -20% chip${NC}\n"

# Test Scenario 7: Price Group
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}Test Scenario 7: Price Group Discount${NC}"
echo -e "${BLUE}========================================${NC}\n"
run_scenario "reset" "Reset first"
run_scenario "price-group" "Customer has 10% discount group"
echo -e "${GREEN}✓ Expected: All items in 'Changed Items' with -10% chips${NC}\n"

# Summary
echo -e "\n${BLUE}========================================${NC}"
echo -e "${GREEN}✨ All test scenarios completed!${NC}"
echo -e "${BLUE}========================================${NC}\n"

echo -e "${YELLOW}📋 Test Summary:${NC}"
echo -e "   1. ✓ Baseline (all unchanged)"
echo -e "   2. ✓ Price change"
echo -e "   3. ✓ Out of stock"
echo -e "   4. ✓ Mixed statuses"
echo -e "   5. ✓ All unavailable"
echo -e "   6. ✓ Override price"
echo -e "   7. ✓ Price group discount\n"

echo -e "${GREEN}🎉 Reorder feature testing complete!${NC}\n"

# Reset to clean state
echo -e "${YELLOW}Resetting to clean state...${NC}"
pnpm exec ts-node scripts/reorder-test-scenarios.ts reset
echo -e "${GREEN}✓ Reset complete${NC}\n"

