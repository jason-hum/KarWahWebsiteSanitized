export const SITE_ASSET_CONFIG_ID = "site_asset_config";

export type LogoVariant = 1 | 2 | 3;

export type LogoPaths = {
  normal: string;
  white: string;
};

export function isLogoVariant(value: number): value is LogoVariant {
  return value === 1 || value === 2 || value === 3;
}

export function normalizeLogoVariant(value: number | null | undefined): LogoVariant {
  const asNumber = typeof value === "number" ? value : Number(value);
  return isLogoVariant(asNumber) ? asNumber : 1;
}

export function getLogoPaths(variant: LogoVariant | number): LogoPaths {
  const safeVariant = normalizeLogoVariant(variant);

  switch (safeVariant) {
    case 2:
      return { normal: "/logo2.png", white: "/logo-white2.png" };
    case 3:
      return { normal: "/logo3.png", white: "/logo-white3.png" };
    default:
      return { normal: "/logo.png", white: "/logo-white.png" };
  }
}
