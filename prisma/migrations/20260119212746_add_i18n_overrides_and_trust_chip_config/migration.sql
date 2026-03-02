-- CreateEnum
CREATE TYPE "I18nLocale" AS ENUM ('en', 'fr', 'zh');

-- CreateTable
CREATE TABLE "I18nOverride" (
    "id" TEXT NOT NULL,
    "namespace" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "locale" "I18nLocale" NOT NULL,
    "value" TEXT NOT NULL,
    "updatedByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "I18nOverride_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HomeTrustChipConfig" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "enabled" JSONB NOT NULL,
    "updatedByUserId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HomeTrustChipConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "I18nOverride_namespace_locale_idx" ON "I18nOverride"("namespace", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "I18nOverride_namespace_key_locale_key" ON "I18nOverride"("namespace", "key", "locale");

-- AddForeignKey
ALTER TABLE "I18nOverride" ADD CONSTRAINT "I18nOverride_updatedByUserId_fkey" FOREIGN KEY ("updatedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomeTrustChipConfig" ADD CONSTRAINT "HomeTrustChipConfig_updatedByUserId_fkey" FOREIGN KEY ("updatedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
