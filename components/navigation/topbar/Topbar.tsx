"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { type Locale } from "@/i18n/config";
import { useTranslations, useLocale } from "next-intl";
import useSWR from "swr";
import Image from "next/image";
import { Link } from "@/i18n/navigation";

import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Autocomplete from "@mui/material/Autocomplete";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";

import SearchIcon from "@mui/icons-material/Search";

import { CART_SUMMARY_KEY, type CartSummary } from "@/lib/cart/types";
import { CartButton, LanguageMenu, LoginButton, NavButton } from "./parts";
import {
  appBarSxScrolled,
  appBarSxTop,
  topbarToolbarSx,
  logoLinkSx,
  searchFieldSx,
  searchIconButtonSx,
} from "./styles";
import { useSiteAssets } from "@/components/site-assets/SiteAssetProvider";
import {
  getProductAutocompleteLabel,
  useProductAutocomplete,
} from "@/components/ui/useProductAutocomplete";
import type { ProductClient } from "@/types/client-product";
import { constructProductSlug } from "@/lib/formatting/sanitizeUrl";

// ============================================================================
// Types
// ============================================================================

type TopbarProps = {
  userName?: string;
  userRole?: string | null;
  initialCartCount?: number;
};

// ============================================================================
// Constants
// ============================================================================

const NAV_ITEMS = [
  { href: "/catalog", labelKey: "catalog.title" },
  { href: "/promotions", labelKey: "promotions.title" },
  { href: "/blogs", labelKey: "blogs.title" },
] as const;

// ============================================================================
// Utils
// ============================================================================

function stripTrailingSlash(p: string) {
  return p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p;
}

function isActivePath(href: string, pathname: string, currentLocale: Locale): boolean {
  if (!pathname) return false;

  const path = stripTrailingSlash(pathname);
  const target = stripTrailingSlash(href);

  if (target === "/") {
    return path === "/" || path === `/${currentLocale}`;
  }

  const candidates = [target, `/${currentLocale}${target}`];
  return candidates.some((base) => path === base || path.startsWith(`${base}/`));
}

function isHomePage(pathname: string | null, locale: Locale): boolean {
  if (!pathname) return false;
  const normalized = stripTrailingSlash(pathname);
  return normalized === "/" || normalized === `/${locale}`;
}

// ============================================================================
// Hooks
// ============================================================================

function useScrollPosition(enterThreshold = 32, exitThreshold = 12) {
  const [atTop, setAtTop] = useState(true);
  const rafId = useRef<number | null>(null);

  useEffect(() => {
    const update = () => {
      rafId.current = null;
      const y = window.scrollY;
      setAtTop((prev) => {
        if (prev && y > enterThreshold) return false;
        if (!prev && y <= exitThreshold) return true;
        return prev;
      });
    };

    const onScroll = () => {
      if (rafId.current !== null) return;
      rafId.current = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      if (rafId.current !== null) {
        window.cancelAnimationFrame(rafId.current);
      }
      window.removeEventListener("scroll", onScroll);
    };
  }, [enterThreshold, exitThreshold]);

  return atTop;
}

async function fetchCartSummary(url: string): Promise<CartSummary> {
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to load cart");
  return res.json();
}

// ============================================================================
// Main Component
// ============================================================================

export default function Topbar({ userName, userRole, initialCartCount = 0 }: TopbarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentLocale = useLocale() as Locale;
  const t = useTranslations();
  const tTopbar = useTranslations("topbar");
  const [isMounted, setIsMounted] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const atTop = useScrollPosition(32, 12);
  const { logoPaths } = useSiteAssets();

  // Derived state
  const isBuyer = userRole === "BUYER";
  const isHome = isHomePage(pathname, currentLocale);
  const isScrolled = isHome ? !atTop : true;
  const logoSrc = isHome && atTop ? logoPaths.white : logoPaths.normal;
  const accountHref = userName
    ? userRole === "ADMIN"
      ? "/dashboard"
      : "/account"
    : "/login";

  // Cart data
  const { data: cartSummary } = useSWR<CartSummary>(
    isBuyer ? CART_SUMMARY_KEY : null,
    fetchCartSummary,
    {
      fallbackData: isBuyer ? { lineItemCount: initialCartCount } : undefined,
    }
  );

  const cartCount = isBuyer ? cartSummary?.lineItemCount ?? 0 : 0;

  const { options: searchOptions, loading: searchLoading } = useProductAutocomplete({
    query: searchValue,
    locale: currentLocale,
    limit: 8,
  });

  // Handlers
  const handleLocaleChange = useCallback(
    (locale: Locale) => {
      const path = pathname ?? "/";
      const query = searchParams.toString();
      const hash = typeof window !== "undefined" ? window.location.hash : "";
      const target = query ? `${path}?${query}` : path;
      router.push(`${target}${hash}`, { locale });
    },
    [pathname, router, searchParams]
  );

  const handleSearchSubmit = useCallback(
    (value?: string) => {
      const q = (value ?? searchValue).trim();
      const target = q ? `/catalog?q=${encodeURIComponent(q)}` : "/catalog";
      router.push(target);
    },
    [searchValue, router]
  );

  const navActive = useMemo(
    () =>
      NAV_ITEMS.reduce<Record<string, boolean>>((acc, item) => {
        acc[item.href] = isActivePath(item.href, pathname, currentLocale);
        return acc;
      }, {}),
    [pathname, currentLocale]
  );

  // Only show the topbar on mobile when we're on the home page
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Ensure we don't briefly show the mobile topbar before the route settles.
  const hideOnMobile = !isMounted || !isHome;

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={[
        isHome && atTop ? appBarSxTop : appBarSxScrolled,
        hideOnMobile && { display: { xs: "none", md: "flex" } },
      ]}
    >
      <Toolbar sx={topbarToolbarSx}>
        {/* Desktop Layout */}
        <Box
          sx={{
            display: { xs: "none", md: "flex" },
            alignItems: "left",
            gap: 2,
            minWidth: 0,
            flexShrink: 0,
          }}
        >
          <Box component={Link} href="/" sx={logoLinkSx}>
            <Image src={logoSrc} alt="logo" width={80} height={30} priority />
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            {NAV_ITEMS.map((item) => (
              <NavButton
                key={item.href}
                href={item.href}
                active={!!navActive[item.href]}
                isScrolled={isScrolled}
              >
                {t(item.labelKey)}
              </NavButton>
            ))}
          </Box>
        </Box>

        {/* Desktop Search */}
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            handleSearchSubmit();
          }}
          sx={{ flexGrow: 1, display: { xs: "none", md: "flex" }, maxWidth: 720 }}
        >
          <Autocomplete<ProductClient, false, false, true>
            freeSolo
            fullWidth
            options={searchOptions}
            loading={searchLoading}
            inputValue={searchValue}
            onInputChange={(_, value) => setSearchValue(value)}
            onChange={(_, value) => {
              if (!value) return;
              if (typeof value === "string") {
                setSearchValue(value);
                handleSearchSubmit(value);
              } else {
                // Navigate directly to product page (hard navigation to bypass modal)
                const productSlug = constructProductSlug(
                  value.item_number,
                  value.desc_en || value.item_description || ""
                );
                window.location.assign(`/products/${productSlug}`);
              }
            }}
            getOptionLabel={(option) =>
              typeof option === "string"
                ? option
                : getProductAutocompleteLabel(option, currentLocale)
            }
            renderOption={(props, option) => (
              <Box
                component="li"
                {...props}
                key={option.item_number}
                sx={{ 
                  display: "flex !important", 
                  flexDirection: "column !important", 
                  gap: 0.25,
                  alignItems: "flex-start !important",
                  textAlign: "left !important",
                  width: "100%"
                }}
              >
                <Box sx={{ fontWeight: 600, width: "100%" }}>{option.item_number}</Box>
                <Box sx={{ fontSize: "0.875rem", color: "text.secondary", width: "100%" }}>
                  {getProductAutocompleteLabel(option, currentLocale).replace(
                    `${option.item_number} — `,
                    ""
                  )}
                </Box>
              </Box>
            )}
            renderInput={(params) => (
              <TextField
                {...params}
                fullWidth
                size="small"
                placeholder={tTopbar("search.placeholder")}
                sx={searchFieldSx(isScrolled)}
                InputProps={{
                  ...params.InputProps,
                  startAdornment: (
                    <InputAdornment position="start">
                      <IconButton
                        type="button"
                        aria-label={tTopbar("search.placeholder")}
                        onClick={() => handleSearchSubmit()}
                        sx={searchIconButtonSx(isScrolled)}
                      >
                        <SearchIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            )}
          />
        </Box>

        {/* Desktop Actions */}
        <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 1 }}>
          <LanguageMenu
            current={currentLocale}
            onChange={handleLocaleChange}
            isScrolled={isScrolled}
          />
          {isBuyer && (
            <CartButton
              label={tTopbar("cart")}
              cartCount={cartCount}
              isScrolled={isScrolled}
            />
          )}
          <LoginButton
            label={userName ? tTopbar("profile") : tTopbar("login")}
            href={accountHref}
            isScrolled={isScrolled}
          />
        </Box>

        {/* Mobile Layout */}
        <Box
          sx={{
            display: { xs: "flex", md: "none" },
            alignItems: "center",
            minWidth: 0,
            flexShrink: 0,
          }}
        >
          <Box component={Link} href="/" sx={logoLinkSx}>
            <Image src={logoSrc} alt="logo" width={80} height={20} priority />
          </Box>
        </Box>

        <Box
          sx={{
            display: { xs: "flex", md: "none" },
            alignItems: "center",
            gap: 0.5,
            ml: "auto",
          }}
        >
          <LanguageMenu current={currentLocale} onChange={handleLocaleChange} compact isScrolled={isScrolled} />
        </Box>
      </Toolbar>
    </AppBar>
  );
}
