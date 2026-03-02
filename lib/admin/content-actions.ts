"use server";

/**
 * Server actions for admin content editor.
 * Handles i18n override upserts + trust chip config with cache revalidation.
 */

import { revalidateTag, revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { I18nLocale } from "@prisma/client";
import {
  validateAllOverrides,
  getI18nCacheTag,
  TRUST_CHIP_CACHE_TAG,
  type TrustChipConfig,
  type ValidationError,
  HOME_KEY_ALLOWLIST,
} from "@/lib/i18n-overrides.server";
import { getAuth } from "@/lib/auth/auth";
import { SITE_ASSET_CONFIG_ID, isLogoVariant, normalizeLogoVariant, type LogoVariant } from "@/lib/site-assets";
import { SITE_ASSETS_CACHE_TAG } from "@/lib/site-assets.server";

// -------------------- types --------------------

export type OverrideInput = {
  locale: I18nLocale;
  key: string;
  value: string;
};

export type SaveHomeContentInput = {
  overrides: OverrideInput[];
  trustChipConfig: TrustChipConfig;
  logoVariant: LogoVariant;
};

export type SaveHomeContentResult =
  | { success: true }
  | { success: false; errors: ValidationError[] };

// -------------------- main save action --------------------

/**
 * Save all home content overrides + trust chip config.
 * Validates, upserts in a transaction, then revalidates all locale caches.
 */
export async function saveHomeContent(
  input: SaveHomeContentInput
): Promise<SaveHomeContentResult> {
  // 1. authz: admin only
  const session = await getAuth();
  if (!session?.id) {
    return {
      success: false,
      errors: [{ field: "_auth", message: "Not authenticated" }],
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { role: true },
  });

  if (user?.role !== "ADMIN") {
    return {
      success: false,
      errors: [{ field: "_auth", message: "Admin access required" }],
    };
  }

  // 2. validate
  const validationErrors = validateAllOverrides(input.overrides);
  if (validationErrors.length > 0) {
    return { success: false, errors: validationErrors };
  }

  // validate trust chip config structure
  const chipKeys = [
    "trust_years",
    "trust_area",
    "trust_certified",
    "service_languages",
    "showProofSection",
  ];
  for (const key of chipKeys) {
    if (typeof input.trustChipConfig[key as keyof TrustChipConfig] !== "boolean") {
      return {
        success: false,
        errors: [
          {
            field: `trustChipConfig.${key}`,
            message: "Must be boolean",
          },
        ],
      };
    }
  }

  const logoVariant = Number(input.logoVariant);
  if (!isLogoVariant(logoVariant)) {
    return {
      success: false,
      errors: [
        {
          field: "logoVariant",
          message: "Logo variant must be 1, 2, or 3",
        },
      ],
    };
  }

  // 3. transactional writes
  try {
    await prisma.$transaction(async (tx) => {
      // upsert each override
      for (const override of input.overrides) {
        // if value is blank, delete instead (optional "reset" behavior)
        if (!override.value.trim()) {
          await tx.i18nOverride.deleteMany({
            where: {
              namespace: "home",
              key: override.key,
              locale: override.locale,
            },
          });
        } else {
          await tx.i18nOverride.upsert({
            where: {
              namespace_key_locale: {
                namespace: "home",
                key: override.key,
                locale: override.locale,
              },
            },
            update: {
              value: override.value,
              updatedByUserId: session.id,
              updatedAt: new Date(),
            },
            create: {
              namespace: "home",
              key: override.key,
              locale: override.locale,
              value: override.value,
              updatedByUserId: session.id,
            },
          });
        }
      }

      // upsert singleton trust chip config
      await tx.homeTrustChipConfig.upsert({
        where: { id: "singleton" },
        update: {
          enabled: input.trustChipConfig,
          updatedByUserId: session.id,
          updatedAt: new Date(),
        },
        create: {
          id: "singleton",
          enabled: input.trustChipConfig,
          updatedByUserId: session.id,
        },
      });

      await tx.siteAssetConfig.upsert({
        where: { id: SITE_ASSET_CONFIG_ID },
        update: {
          logoVariant,
          updatedByUserId: session.id,
          updatedAt: new Date(),
        },
        create: {
          id: SITE_ASSET_CONFIG_ID,
          logoVariant,
          updatedByUserId: session.id,
        },
      });
    });
  } catch (error) {
    console.error("Failed to save home content:", error);
    return {
      success: false,
      errors: [
        {
          field: "_db",
          message: "Database error occurred",
        },
      ],
    };
  }

  // 4. revalidate cache tags
  revalidateTag(getI18nCacheTag("en", "home"));
  revalidateTag(getI18nCacheTag("fr", "home"));
  revalidateTag(getI18nCacheTag("zh", "home"));
  revalidateTag(TRUST_CHIP_CACHE_TAG);
  revalidateTag(SITE_ASSETS_CACHE_TAG);

  // also revalidate home page paths (insurance for any static-generated routes)
  revalidatePath("/en", "page");
  revalidatePath("/fr", "page");
  revalidatePath("/zh", "page");
  revalidatePath("/", "page");

  return { success: true };
}

// -------------------- load current state --------------------

export type HomeContentState = {
  overrides: {
    en: Record<string, string>;
    fr: Record<string, string>;
    zh: Record<string, string>;
  };
  baseMessages: {
    en: Record<string, string>;
    fr: Record<string, string>;
    zh: Record<string, string>;
  };
  trustChipConfig: TrustChipConfig;
  logoVariant: LogoVariant;
  allowlist: readonly string[];
};

/**
 * Load current overrides + base messages + trust chip config.
 * Used by admin UI to show current state and diff.
 */
export async function loadHomeContent(): Promise<HomeContentState> {
  // fetch overrides
  const allOverrides = await prisma.i18nOverride.findMany({
    where: { namespace: "home" },
    select: { locale: true, key: true, value: true },
  });

  const overridesByLocale: HomeContentState["overrides"] = {
    en: {},
    fr: {},
    zh: {},
  };

  for (const override of allOverrides) {
    overridesByLocale[override.locale][override.key] = override.value;
  }

  // fetch trust chip config
  const chipConfig = await prisma.homeTrustChipConfig.findUnique({
    where: { id: "singleton" },
    select: { enabled: true },
  });

  const trustChipDefaults: TrustChipConfig = {
    trust_years: true,
    trust_area: true,
    trust_certified: true,
    service_languages: true,
    showProofSection: true,
  };

  const trustChipConfig: TrustChipConfig = chipConfig?.enabled
    ? {
        ...trustChipDefaults,
        ...(chipConfig.enabled as Partial<TrustChipConfig>),
      }
    : trustChipDefaults;

  const assetConfig = await prisma.siteAssetConfig.findUnique({
    where: { id: SITE_ASSET_CONFIG_ID },
    select: { logoVariant: true },
  });

  const logoVariant = normalizeLogoVariant(assetConfig?.logoVariant);

  // load base messages
  const enBase = (await import("@/messages/en.json")).default.home;
  const frBase = (await import("@/messages/fr.json")).default.home;
  const zhBase = (await import("@/messages/zh.json")).default.home;

  // filter to allowlist only
  const filterKeys = (obj: Record<string, string>) => {
    const filtered: Record<string, string> = {};
    for (const key of HOME_KEY_ALLOWLIST) {
      if (key in obj) {
        filtered[key] = obj[key];
      }
    }
    return filtered;
  };

  return {
    overrides: overridesByLocale,
    baseMessages: {
      en: filterKeys(enBase),
      fr: filterKeys(frBase),
      zh: filterKeys(zhBase),
    },
    trustChipConfig,
    logoVariant,
    allowlist: HOME_KEY_ALLOWLIST,
  };
}

// -------------------- reset action --------------------

/**
 * Reset a specific key back to default (delete override).
 */
export async function resetOverride(
  locale: I18nLocale,
  key: string
): Promise<SaveHomeContentResult> {
  // authz
  const session = await getAuth();
  if (!session?.id) {
    return {
      success: false,
      errors: [{ field: "_auth", message: "Not authenticated" }],
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { role: true },
  });

  if (user?.role !== "ADMIN") {
    return {
      success: false,
      errors: [{ field: "_auth", message: "Admin access required" }],
    };
  }

  if (!HOME_KEY_ALLOWLIST.includes(key as (typeof HOME_KEY_ALLOWLIST)[number])) {
    return {
      success: false,
      errors: [{ field: `${locale}.${key}`, message: "Key is not in the allowlist" }],
    };
  }

  // delete
  await prisma.i18nOverride.deleteMany({
    where: {
      namespace: "home",
      key,
      locale,
    },
  });

  // revalidate
  revalidateTag(getI18nCacheTag(locale, "home"));
  revalidatePath(`/${locale}`, "page");

  return { success: true };
}
