export const SUPPORTED_LOCALES = ["en", "fr", "zh"] as const;
export type Locale = typeof SUPPORTED_LOCALES[number];
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_COOKIE = "locale";
export const LOCALE_COOKIE_MAX_AGE_S = 60 * 60 * 24 * 365;

export function isLocale(value: string | null | undefined): value is Locale {
  return SUPPORTED_LOCALES.includes(value as Locale);
}

export const locales = SUPPORTED_LOCALES;
export const defaultLocale = DEFAULT_LOCALE;
