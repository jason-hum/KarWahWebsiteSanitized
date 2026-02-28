// middleware.ts
import createIntlMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "@/i18n/routing";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE_S,
  isLocale,
} from "@/i18n/config";
import { CSRF_COOKIE } from "./lib/csrf-const";

const handleI18n = createIntlMiddleware(routing)

const CSRF_MAX_AGE_S = 60 * 60 // 1h
const LOCALE_COOKIE_SAMESITE = "lax";

function getPathLocale(pathname: string) {
  const segment = pathname.split("/")[1]?.toLowerCase();
  return isLocale(segment) ? segment : null;
}

function getCookieLocale(req: NextRequest) {
  const value = req.cookies.get(LOCALE_COOKIE)?.value?.toLowerCase();
  return isLocale(value) ? value : null;
}

function parseAcceptLanguage(header: string | null) {
  if (!header) return [];
  return header
    .split(",")
    .map((part, index) => {
      const [langPart, ...params] = part.trim().split(";");
      const lang = langPart?.trim().toLowerCase();
      if (!lang || lang === "*") return null;
      let q = 1;
      for (const param of params) {
        const [key, value] = param.trim().split("=");
        if (key === "q" && value) {
          const parsed = Number.parseFloat(value);
          if (!Number.isNaN(parsed)) {
            q = parsed;
          }
          break;
        }
      }
      return { lang, q, index };
    })
    .filter((entry): entry is { lang: string; q: number; index: number } => !!entry)
    .sort((a, b) => b.q - a.q || a.index - b.index)
    .map((entry) => entry.lang);
}

function getHeaderLocale(header: string | null) {
  const languages = parseAcceptLanguage(header);
  for (const lang of languages) {
    if (isLocale(lang)) return lang;
  }
  for (const lang of languages) {
    const base = lang.split("-")[0];
    if (isLocale(base)) return base;
  }
  return null;
}

function buildLocalizedPathname(locale: string, pathname: string) {
  if (pathname === "/") return `/${locale}`;
  return `/${locale}${pathname}`;
}

function shouldSetLocaleCookie(req: NextRequest, locale: string) {
  const current = req.cookies.get(LOCALE_COOKIE)?.value?.toLowerCase();
  return current !== locale;
}

function setLocaleCookie(res: NextResponse, locale: string) {
  res.cookies.set({
    name: LOCALE_COOKIE,
    value: locale,
    path: "/",
    sameSite: LOCALE_COOKIE_SAMESITE,
    maxAge: LOCALE_COOKIE_MAX_AGE_S,
  });
}

export default function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  const pathLocale = getPathLocale(pathname);

  if (!pathLocale) {
    const cookieLocale = getCookieLocale(req);
    const headerLocale = getHeaderLocale(req.headers.get("accept-language"));
    const locale = cookieLocale ?? headerLocale ?? DEFAULT_LOCALE;
    const url = req.nextUrl.clone();
    url.pathname = buildLocalizedPathname(locale, pathname);
    const res = NextResponse.redirect(url, 307);
    if (shouldSetLocaleCookie(req, locale)) {
      setLocaleCookie(res, locale);
    }
    return res;
  }

  // run i18n after we've confirmed the locale prefix is present
  const res = handleI18n(req);
  if (shouldSetLocaleCookie(req, pathLocale)) {
    setLocaleCookie(res, pathLocale);
  }

  // only set if missing
  if (!req.cookies.get(CSRF_COOKIE)) {
    // use web crypto in edge, not node:crypto
    const token = crypto.randomUUID().replace(/-/g, '')
    res.cookies.set({
      name: CSRF_COOKIE,
      value: token,
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: CSRF_MAX_AGE_S
    })
  }

  res.headers.set("x-current-path", pathname);
  res.headers.set("x-current-locale", pathLocale);

  return res
}

export const config = {
  matcher: '/((?!api|trpc|_next|_vercel|.*\\..*).*)'
}
