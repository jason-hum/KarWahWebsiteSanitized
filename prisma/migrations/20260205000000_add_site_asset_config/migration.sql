CREATE TABLE "SiteAssetConfig" (
    "id" TEXT NOT NULL DEFAULT 'site_asset_config',
    "logoVariant" INTEGER NOT NULL DEFAULT 1,
    "updatedByUserId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteAssetConfig_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "SiteAssetConfig" ADD CONSTRAINT "SiteAssetConfig_logoVariant_check" CHECK ("logoVariant" >= 1 AND "logoVariant" <= 3);

ALTER TABLE "SiteAssetConfig" ADD CONSTRAINT "SiteAssetConfig_updatedByUserId_fkey" FOREIGN KEY ("updatedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
