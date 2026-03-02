-- CreateEnum
CREATE TYPE "InsightStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "Insight" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "status" "InsightStatus" NOT NULL DEFAULT 'DRAFT',
    "titleEn" TEXT NOT NULL,
    "titleFr" TEXT,
    "titleZh" TEXT,
    "bodyEnHtml" TEXT NOT NULL,
    "bodyFrHtml" TEXT,
    "bodyZhHtml" TEXT,
    "excerptEn" TEXT,
    "excerptFr" TEXT,
    "excerptZh" TEXT,
    "coverImageKey" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Insight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InsightProduct" (
    "insightId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,

    CONSTRAINT "InsightProduct_pkey" PRIMARY KEY ("insightId","productId")
);

-- CreateTable
CREATE TABLE "InsightCategory" (
    "insightId" TEXT NOT NULL,
    "categoryEn" TEXT NOT NULL,

    CONSTRAINT "InsightCategory_pkey" PRIMARY KEY ("insightId","categoryEn")
);

-- CreateIndex
CREATE UNIQUE INDEX "Insight_slug_key" ON "Insight"("slug");

-- CreateIndex
CREATE INDEX "Insight_status_publishedAt_idx" ON "Insight"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "Insight_createdAt_idx" ON "Insight"("createdAt");

-- CreateIndex
CREATE INDEX "InsightProduct_productId_idx" ON "InsightProduct"("productId");

-- CreateIndex
CREATE INDEX "InsightCategory_categoryEn_idx" ON "InsightCategory"("categoryEn");

-- AddForeignKey
ALTER TABLE "InsightProduct" ADD CONSTRAINT "InsightProduct_insightId_fkey" FOREIGN KEY ("insightId") REFERENCES "Insight"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InsightProduct" ADD CONSTRAINT "InsightProduct_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("item_number") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InsightCategory" ADD CONSTRAINT "InsightCategory_insightId_fkey" FOREIGN KEY ("insightId") REFERENCES "Insight"("id") ON DELETE CASCADE ON UPDATE CASCADE;
