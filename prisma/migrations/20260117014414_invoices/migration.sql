-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "officialInvoiceStorageKey" TEXT,
ADD COLUMN     "officialInvoiceUploadedAt" TIMESTAMP(3),
ADD COLUMN     "officialInvoiceUrl" TEXT;
