/*
  Warnings:

  - You are about to drop the `Item` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "MerchItemKind" AS ENUM ('PRODUCT');

-- CreateEnum
CREATE TYPE "PromoType" AS ENUM ('PERCENT_OFF', 'FIXED_OFF');

-- DropForeignKey
ALTER TABLE "public"."CartItem" DROP CONSTRAINT "CartItem_item_number_fkey";

-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "priceGroupCode" TEXT;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "discount" INTEGER NOT NULL DEFAULT 0;

-- DropTable
DROP TABLE "public"."Item";

-- CreateTable
CREATE TABLE "MerchList" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MerchList_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MerchItem" (
    "id" TEXT NOT NULL,
    "merchListId" TEXT NOT NULL,
    "kind" "MerchItemKind" NOT NULL DEFAULT 'PRODUCT',
    "productId" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "badgeText" TEXT,

    CONSTRAINT "MerchItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Promo" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "type" "PromoType" NOT NULL,
    "value" INTEGER NOT NULL,
    "customerId" TEXT,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "minSubtotalCents" INTEGER,
    "maxDiscountCents" INTEGER,
    "allowedCustomerId" TEXT,
    "allowedPriceGroupCode" TEXT,
    "firstOrderOnly" BOOLEAN NOT NULL DEFAULT false,
    "maxRedemptions" INTEGER,
    "maxRedemptionsPerCustomer" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Promo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromoRedemption" (
    "id" TEXT NOT NULL,
    "promoId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "discountCents" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromoRedemption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromoProduct" (
    "promoId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,

    CONSTRAINT "PromoProduct_pkey" PRIMARY KEY ("promoId","productId")
);

-- CreateIndex
CREATE UNIQUE INDEX "MerchList_key_key" ON "MerchList"("key");

-- CreateIndex
CREATE INDEX "MerchItem_merchListId_rank_idx" ON "MerchItem"("merchListId", "rank");

-- CreateIndex
CREATE INDEX "MerchItem_startsAt_endsAt_idx" ON "MerchItem"("startsAt", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "MerchItem_merchListId_productId_key" ON "MerchItem"("merchListId", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "Promo_code_key" ON "Promo"("code");

-- CreateIndex
CREATE UNIQUE INDEX "PromoRedemption_orderId_key" ON "PromoRedemption"("orderId");

-- CreateIndex
CREATE INDEX "PromoRedemption_promoId_idx" ON "PromoRedemption"("promoId");

-- CreateIndex
CREATE INDEX "PromoProduct_productId_idx" ON "PromoProduct"("productId");

-- CreateIndex
CREATE INDEX "Customer_priceGroupCode_idx" ON "Customer"("priceGroupCode");

-- CreateIndex
CREATE INDEX "Order_userId_idx" ON "Order"("userId");

-- CreateIndex
CREATE INDEX "Order_customerId_idx" ON "Order"("customerId");

-- AddForeignKey
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_priceGroupCode_fkey" FOREIGN KEY ("priceGroupCode") REFERENCES "PriceGroup"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MerchItem" ADD CONSTRAINT "MerchItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("item_number") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MerchItem" ADD CONSTRAINT "MerchItem_merchListId_fkey" FOREIGN KEY ("merchListId") REFERENCES "MerchList"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoRedemption" ADD CONSTRAINT "PromoRedemption_promoId_fkey" FOREIGN KEY ("promoId") REFERENCES "Promo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoRedemption" ADD CONSTRAINT "PromoRedemption_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoProduct" ADD CONSTRAINT "PromoProduct_promoId_fkey" FOREIGN KEY ("promoId") REFERENCES "Promo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoProduct" ADD CONSTRAINT "PromoProduct_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("item_number") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_item_number_fkey" FOREIGN KEY ("item_number") REFERENCES "Product"("item_number") ON DELETE RESTRICT ON UPDATE CASCADE;
