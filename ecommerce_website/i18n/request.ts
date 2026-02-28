import {getRequestConfig} from 'next-intl/server';
import {hasLocale} from 'next-intl';
import {routing} from './routing';
import {getHomeOverrides, mergeOverrides} from '@/lib/i18n-overrides.server';
import type {I18nLocale} from '@prisma/client';
 
export default getRequestConfig(async ({requestLocale}) => {
  // Typically corresponds to the `[locale]` segment
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;
 
  // Load base messages from JSON
  const baseMessages = (await import(`../messages/${locale}.json`)).default;
  
  // Fetch and merge home overrides from database (cached with tag)
  const overrides = await getHomeOverrides(locale as I18nLocale);
  const mergedHome = mergeOverrides(baseMessages.home || {}, overrides);
  
  return {
    locale,
    messages: {
      ...baseMessages,
      home: mergedHome,
    }
  };
});