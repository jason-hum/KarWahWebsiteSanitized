-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "controlAccount" TEXT,
ADD COLUMN     "termsCode" TEXT,
ADD COLUMN     "name1" TEXT,
ADD COLUMN     "name2" TEXT,
ADD COLUMN     "street1" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "state" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "zipPostalCode" TEXT,
ADD COLUMN     "telephone" TEXT,
ADD COLUMN     "fax" TEXT,
ADD COLUMN     "contactName" TEXT,
ADD COLUMN     "contactEmail" TEXT,
ADD COLUMN     "salesperson" TEXT,
ADD COLUMN     "reportGroup" TEXT,
ADD COLUMN     "territory" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Customer_kw_customer_id_key" ON "Customer"("kw_customer_id");

-- CreateIndex
CREATE INDEX "Customer_kw_customer_id_idx" ON "Customer"("kw_customer_id");
