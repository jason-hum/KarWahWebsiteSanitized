"use client";

import { createContext, useContext, useMemo } from "react";
import { getLogoPaths, normalizeLogoVariant, type LogoPaths, type LogoVariant } from "@/lib/site-assets";

type SiteAssetContextValue = {
  logoVariant: LogoVariant;
  logoPaths: LogoPaths;
};

const SiteAssetContext = createContext<SiteAssetContextValue | null>(null);

type SiteAssetProviderProps = {
  children: React.ReactNode;
  initialLogoVariant: LogoVariant;
};

export function SiteAssetProvider({ children, initialLogoVariant }: SiteAssetProviderProps) {
  const safeVariant = normalizeLogoVariant(initialLogoVariant);
  const value = useMemo(
    () => ({
      logoVariant: safeVariant,
      logoPaths: getLogoPaths(safeVariant),
    }),
    [safeVariant]
  );

  return <SiteAssetContext.Provider value={value}>{children}</SiteAssetContext.Provider>;
}

export function useSiteAssets(): SiteAssetContextValue {
  const context = useContext(SiteAssetContext);

  if (context) {
    return context;
  }

  const fallbackVariant = normalizeLogoVariant(1);
  return {
    logoVariant: fallbackVariant,
    logoPaths: getLogoPaths(fallbackVariant),
  };
}
