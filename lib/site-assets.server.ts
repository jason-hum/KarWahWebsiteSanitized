import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { normalizeLogoVariant, SITE_ASSET_CONFIG_ID, type LogoVariant } from "@/lib/site-assets";

export const SITE_ASSETS_CACHE_TAG = "site:assets";

export type SiteAssetConfig = {
  logoVariant: LogoVariant;
};

export async function getSiteAssetConfig(): Promise<SiteAssetConfig> {
  const getCachedConfig = unstable_cache(
    async () => {
      const config = await prisma.siteAssetConfig.findUnique({
        where: { id: SITE_ASSET_CONFIG_ID },
        select: { logoVariant: true },
      });

      return {
        logoVariant: normalizeLogoVariant(config?.logoVariant),
      };
    },
    ["site-asset-config"],
    {
      tags: [SITE_ASSETS_CACHE_TAG],
      revalidate: 3600,
    }
  );

  return getCachedConfig();
}
