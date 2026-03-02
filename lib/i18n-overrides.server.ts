/**
 * Server-side i18n override management with Next.js cache tags
 * for instant revalidation after admin content updates
 */

import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { I18nLocale } from "@prisma/client";

export type I18nOverrideRecord = {
  key: string;
  value: string;
};

export type TrustChipConfig = {
  trust_years: boolean;
  trust_area: boolean;
  trust_certified: boolean;
  service_languages: boolean;
  showProofSection: boolean;
};

// -------------------- cache tags --------------------

export function getI18nCacheTag(locale: I18nLocale, namespace = "home") {
  return `i18n:${namespace}:${locale}`;
}

export const TRUST_CHIP_CACHE_TAG = "i18n:home:trustchips";

// -------------------- cached fetchers --------------------

/**
 * Fetch all i18n overrides for a given locale and namespace.
 * Cached with locale-specific tag for targeted revalidation.
 */
export async function getHomeOverrides(locale: I18nLocale): Promise<I18nOverrideRecord[]> {
  const getCachedOverrides = unstable_cache(
    async () => {
      const overrides = await prisma.i18nOverride.findMany({
        where: {
          namespace: "home",
          locale,
        },
        select: {
          key: true,
          value: true,
        },
      });

      return overrides;
    },
    [`home-overrides-${locale}`],
    {
      tags: [getI18nCacheTag(locale, "home")],
      revalidate: 3600, // 1 hour TTL safety net; tags handle freshness
    }
  );

  return getCachedOverrides();
}

/**
 * Fetch trust chip visibility config.
 * Cached with global trust chip tag.
 */
export async function getTrustChipConfig(): Promise<TrustChipConfig> {
  const getCachedConfig = unstable_cache(
    async () => {
      const config = await prisma.homeTrustChipConfig.findUnique({
        where: { id: "singleton" },
        select: { enabled: true },
      });

      // default: all enabled
      const defaults: TrustChipConfig = {
        trust_years: true,
        trust_area: true,
        trust_certified: true,
        service_languages: true,
        showProofSection: true,
      };

      if (!config || !config.enabled) {
        return defaults;
      }

      return {
        ...defaults,
        ...(config.enabled as Partial<TrustChipConfig>),
      } as TrustChipConfig;
    },
    ["trust-chip-config"],
    {
      tags: [TRUST_CHIP_CACHE_TAG],
      revalidate: 3600,
    }
  );

  return getCachedConfig();
}

// -------------------- merge helper --------------------

/**
 * Merge overrides into base messages.home object
 */
export function mergeOverrides(
  baseMessages: Record<string, string>,
  overrides: I18nOverrideRecord[]
): Record<string, string> {
  const merged: Record<string, string> = { ...baseMessages };

  for (const override of overrides) {
    merged[override.key] = override.value;
  }

  return merged;
}

// -------------------- allowlist (server-side enforcement) --------------------

/**
 * List of home.* keys that admins are allowed to override.
 * Anything not in this list will be rejected server-side.
 */
export const HOME_KEY_ALLOWLIST = [
  "hero_h1",
  "hero_subhead",
  "trust_years",
  "trust_area",
  "trust_certified",
  "service_languages",
  "cta_login",
  "cta_request_account",
  "cta_browse_catalog",
  "how_title",
  "how_request_title",
  "how_request_desc",
  "how_approval_title",
  "how_approval_desc",
  "how_cutoff_title",
  "how_cutoff_desc",
  "quick_actions_title",
  "quick_action_catalog",
  "quick_action_reorder",
  "quick_action_specials",
  "quick_action_delivery",
  "contact_title",
  "contact_phone_label",
  "contact_phone_value",
  "contact_messaging_label",
  "contact_messaging_value",
  "contact_hours_label",
  "contact_hours_value",
  "contact_form_cta",
  "contact_delivery_details",
  "contact_urgent_line",
  "logistics_delivery_title",
  "logistics_schedule_label",
  "logistics_schedule_value",
  "logistics_cutoff_label",
  "logistics_cutoff_value",
  "logistics_minimum_label",
  "logistics_minimum_value",
  "logistics_area_title",
  "logistics_area_desc",
  "why_inventory_title",
  "why_inventory_desc",
  "why_pricing_title",
  "why_pricing_desc",
  "why_tailored_title",
  "why_tailored_desc",
  "why_delivery_title",
  "why_delivery_desc",
  "why_support_title",
  "why_support_desc",
  "wholesale_notice_title",
  "wholesale_notice_desc1",
  "wholesale_notice_desc2",
  "wholesale_notice_brief",
  "proof_card1_name",
  "proof_card1_cuisine",
  "proof_card1_area",
  "proof_card1_outcome",
  "proof_card2_name",
  "proof_card2_cuisine",
  "proof_card2_area",
  "proof_card2_outcome",
  "proof_card3_name",
  "proof_card3_cuisine",
  "proof_card3_area",
  "proof_card3_outcome",
  "blogs_subtitle",
] as const;

export type HomeKeyAllowlist = (typeof HOME_KEY_ALLOWLIST)[number];

const isHomeKeyAllowlist = (value: string): value is HomeKeyAllowlist =>
  HOME_KEY_ALLOWLIST.some((allowed) => allowed === value);

// -------------------- validation --------------------

export type ValidationError = {
  field: string;
  message: string;
};

const MAX_LENGTH_STANDARD = 300;
const MAX_LENGTH_LONG = 1000;

/**
 * Validate a single override value
 */
export function validateOverride(
  key: string,
  value: string,
  locale: I18nLocale
): ValidationError | null {
  // allowlist check
  if (!isHomeKeyAllowlist(key)) {
    return {
      field: `${locale}.${key}`,
      message: `Key "${key}" is not in the allowlist`,
    };
  }

  // max length
  const maxLen =
    key.includes("desc") || key.includes("value") || key === "hero_subhead"
      ? MAX_LENGTH_LONG
      : MAX_LENGTH_STANDARD;

  if (value.length > maxLen) {
    return {
      field: `${locale}.${key}`,
      message: `Value exceeds max length of ${maxLen} characters`,
    };
  }

  // strict format for contact_hours_value in fr/zh
  if (key === "contact_hours_value" && (locale === "fr" || locale === "zh")) {
    if (value.trim().length === 0) {
      return null;
    }
    // expect structure similar to en: "Mon–Fri 9:00 AM–5:00 PM (Warehouse pickup 8:00 AM–4:00 PM)"
    // simple heuristic: must contain time patterns
    const hasTimePattern = /\d{1,2}:\d{2}/.test(value);
    if (!hasTimePattern) {
      return {
        field: `${locale}.${key}`,
        message: `Must contain time format (e.g. 9:00)`,
      };
    }
  }

  return null;
}

/**
 * Validate all overrides in a payload
 */
export function validateAllOverrides(
  overrides: Array<{ locale: I18nLocale; key: string; value: string }>
): ValidationError[] {
  const errors: ValidationError[] = [];

  for (const override of overrides) {
    const error = validateOverride(override.key, override.value, override.locale);
    if (error) {
      errors.push(error);
    }
  }

  return errors;
}
