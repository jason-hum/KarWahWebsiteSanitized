/*
  Warnings:

  - The primary key for the `Product` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `base_price_cents` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `brandId` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `id` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `isActive` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `line` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `name_en` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `name_fr` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `name_zh` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `sku` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `stockQty` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `uom` on the `Product` table. All the data in the column will be lost.
  - Added the required column `item_description` to the `Product` table without a default value. This is not possible if the table is not empty.
  - Added the required column `item_number` to the `Product` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."OrderItem" DROP CONSTRAINT "OrderItem_productId_fkey";

-- DropForeignKey
ALTER TABLE "public"."OverridePrice" DROP CONSTRAINT "OverridePrice_productId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Product" DROP CONSTRAINT "Product_brandId_fkey";

-- DropIndex
DROP INDEX "public"."Product_brandId_idx";

-- DropIndex
DROP INDEX "public"."Product_line_idx";

-- DropIndex
DROP INDEX "public"."Product_name_en_idx";

-- DropIndex
DROP INDEX "public"."Product_name_fr_idx";

-- DropIndex
DROP INDEX "public"."Product_name_zh_idx";

-- DropIndex
DROP INDEX "public"."Product_sku_key";

-- AlterTable
ALTER TABLE "public"."Product" DROP CONSTRAINT "Product_pkey",
DROP COLUMN "base_price_cents",
DROP COLUMN "brandId",
DROP COLUMN "id",
DROP COLUMN "isActive",
DROP COLUMN "line",
DROP COLUMN "name_en",
DROP COLUMN "name_fr",
DROP COLUMN "name_zh",
DROP COLUMN "sku",
DROP COLUMN "stockQty",
DROP COLUMN "uom",
ADD COLUMN     "alt_factor" DECIMAL(16,4),
ADD COLUMN     "alt_selling_price" DECIMAL(16,4),
ADD COLUMN     "alt_selling_unit" TEXT,
ADD COLUMN     "brand_en" TEXT,
ADD COLUMN     "brand_fr" TEXT,
ADD COLUMN     "brand_zh" TEXT,
ADD COLUMN     "category_en" TEXT,
ADD COLUMN     "category_fr" TEXT,
ADD COLUMN     "category_num" VARCHAR(64),
ADD COLUMN     "category_zh" TEXT,
ADD COLUMN     "desc_en" TEXT,
ADD COLUMN     "desc_fr" TEXT,
ADD COLUMN     "desc_zh" TEXT,
ADD COLUMN     "detail_en" TEXT,
ADD COLUMN     "detail_fr" TEXT,
ADD COLUMN     "detail_zh" TEXT,
ADD COLUMN     "inventory_qty" INTEGER,
ADD COLUMN     "item_description" TEXT NOT NULL,
ADD COLUMN     "item_number" VARCHAR(64) NOT NULL,
ADD COLUMN     "main_en" TEXT,
ADD COLUMN     "main_fr" TEXT,
ADD COLUMN     "main_zh" TEXT,
ADD COLUMN     "photo_file" TEXT,
ADD COLUMN     "pkg_size_en" TEXT,
ADD COLUMN     "pkg_size_fr" TEXT,
ADD COLUMN     "pkg_size_zh" TEXT,
ADD COLUMN     "selling_price" DECIMAL(16,4),
ADD COLUMN     "selling_unit" TEXT,
ADD COLUMN     "stocking_unit" TEXT,
ADD CONSTRAINT "Product_pkey" PRIMARY KEY ("item_number");

-- CreateIndex
CREATE INDEX "Product_category_num_idx" ON "public"."Product"("category_num");

-- AddForeignKey
ALTER TABLE "public"."OverridePrice" ADD CONSTRAINT "OverridePrice_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("item_number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("item_number") ON DELETE RESTRICT ON UPDATE CASCADE;
