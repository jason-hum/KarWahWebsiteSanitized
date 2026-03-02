-- rename Insight objects to Blog equivalents
ALTER TYPE "InsightStatus" RENAME TO "BlogStatus";

ALTER TABLE "InsightProduct" RENAME TO "BlogProduct";
ALTER TABLE "InsightCategory" RENAME TO "BlogCategory";
ALTER TABLE "Insight" RENAME TO "Blog";

ALTER TABLE "BlogProduct" RENAME COLUMN "insightId" TO "blogId";
ALTER TABLE "BlogCategory" RENAME COLUMN "insightId" TO "blogId";

ALTER TABLE "Blog" RENAME CONSTRAINT "Insight_pkey" TO "Blog_pkey";
ALTER TABLE "BlogProduct" RENAME CONSTRAINT "InsightProduct_pkey" TO "BlogProduct_pkey";
ALTER TABLE "BlogCategory" RENAME CONSTRAINT "InsightCategory_pkey" TO "BlogCategory_pkey";

ALTER TABLE "BlogProduct" RENAME CONSTRAINT "InsightProduct_insightId_fkey" TO "BlogProduct_blogId_fkey";
ALTER TABLE "BlogProduct" RENAME CONSTRAINT "InsightProduct_productId_fkey" TO "BlogProduct_productId_fkey";
ALTER TABLE "BlogCategory" RENAME CONSTRAINT "InsightCategory_insightId_fkey" TO "BlogCategory_blogId_fkey";

ALTER INDEX "Insight_slug_key" RENAME TO "Blog_slug_key";
ALTER INDEX "Insight_status_publishedAt_idx" RENAME TO "Blog_status_publishedAt_idx";
ALTER INDEX "Insight_createdAt_idx" RENAME TO "Blog_createdAt_idx";
ALTER INDEX "InsightProduct_productId_idx" RENAME TO "BlogProduct_productId_idx";
ALTER INDEX "InsightCategory_categoryEn_idx" RENAME TO "BlogCategory_categoryEn_idx";
