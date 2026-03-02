import { defineRouting } from "next-intl/routing";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE_S,
  SUPPORTED_LOCALES,
} from "./config";
 
export const routing = defineRouting({
  // A list of all locales that are supported
  locales: SUPPORTED_LOCALES,
 
  // Used when no locale matches
  defaultLocale: DEFAULT_LOCALE,

  localeCookie: {
    name: LOCALE_COOKIE,
    sameSite: "lax",
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE_S,
  },
});
