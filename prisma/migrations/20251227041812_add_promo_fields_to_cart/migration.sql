-- AlterTable
ALTER TABLE "public"."Cart" ADD COLUMN     "promoCode" TEXT,
ADD COLUMN     "promoDiscountCents" INTEGER NOT NULL DEFAULT 0;
