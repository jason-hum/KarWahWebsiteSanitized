/*
  Warnings:

  - You are about to drop the column `subtotalPreviewCents` on the `Cart` table. All the data in the column will be lost.
  - You are about to drop the column `taxPreviewCents` on the `Cart` table. All the data in the column will be lost.
  - You are about to drop the column `totalPreviewCents` on the `Cart` table. All the data in the column will be lost.
  - Made the column `selling_price` on table `Product` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "public"."Cart" DROP COLUMN "subtotalPreviewCents",
DROP COLUMN "taxPreviewCents",
DROP COLUMN "totalPreviewCents";

-- AlterTable
ALTER TABLE "public"."Product" ALTER COLUMN "selling_price" SET NOT NULL;
