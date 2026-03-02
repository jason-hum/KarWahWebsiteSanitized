-- AlterTable
ALTER TABLE "PromoProduct" ADD COLUMN     "fixedPriceCents" INTEGER;

-- CreateIndex
CREATE INDEX "Cart_userId_customerId_status_idx" ON "Cart"("userId", "customerId", "status");
