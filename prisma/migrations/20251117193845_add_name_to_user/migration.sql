/*
  Warnings:

  - You are about to drop the column `company` on the `Customer` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."Customer" DROP COLUMN "company",
ADD COLUMN     "kw_customer_id" INTEGER,
ADD COLUMN     "name" TEXT;

-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "name" TEXT NOT NULL DEFAULT 'Guest';
