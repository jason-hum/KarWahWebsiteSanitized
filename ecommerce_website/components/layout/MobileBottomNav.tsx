"use client";

import { useEffect, useMemo, useState } from "react";
import { BottomNavigation, BottomNavigationAction, Paper } from "@mui/material";
import {
  Home as HomeIcon,
  Storefront as StorefrontIcon,
  Bookmark as BookmarkIcon,
  ReceiptLong as ReceiptLongIcon,
  Person as PersonIcon,
} from "@mui/icons-material";
import { Link, usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

type MobileNavTab = "home" | "catalog" | "list" | "orders" | "account";

function getTabFromPath(path: string): MobileNavTab | null {
  if (path === "/" || path.startsWith("/home")) return "home";
  if (path.startsWith("/catalog") || path.startsWith("/products")) {
    return "catalog";
  }
  if (path.startsWith("/saved") || path.startsWith("/list")) return "list";
  if (path.startsWith("/orders") || path.startsWith("/purchase-orders") || path.startsWith("/invoices") || path.startsWith("/cart")) {
    return "orders";
  }
  if (path.startsWith("/account") || path.startsWith("/dashboard")) return "account";
  return null;
}

export default function MobileBottomNav() {
  const pathname = usePathname();
  const t = useTranslations("mobile_nav");

  const normalizedPath = useMemo(() => {
    if (!pathname) return null;
    return pathname.replace(/^\/[a-z]{2}(\/|$)/, "/");
  }, [pathname]);

  const inferredTab = useMemo(
    () => (normalizedPath ? getTabFromPath(normalizedPath) : null),
    [normalizedPath]
  );
  const [lastRelevantTab, setLastRelevantTab] = useState<MobileNavTab>(() => inferredTab ?? "home");

  useEffect(() => {
    if (inferredTab) {
      setLastRelevantTab(inferredTab);
    }
  }, [inferredTab]);

  const activeTab = inferredTab ?? lastRelevantTab;

  return (
    <Paper
      sx={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: (theme) => theme.zIndex.appBar,
        display: { xs: "block", md: "none" },
        borderTop: 1,
        borderColor: "divider",
      }}
      elevation={8}
    >
      <BottomNavigation
        value={activeTab}
        showLabels
        sx={{
          height: 64,
          "& .MuiBottomNavigationAction-root": {
            minWidth: 0,
            padding: "6px 0",
          },
          "& .MuiBottomNavigationAction-label": {
            fontSize: "0.75rem",
            fontWeight: 500,
            "&.Mui-selected": {
              fontSize: "0.75rem",
              fontWeight: 600,
            },
          },
        }}
      >
        <BottomNavigationAction
          label={t("home")}
          value="home"
          icon={<HomeIcon />}
          component={Link}
          href="/"
          sx={{ color: activeTab === "home" ? "primary.main" : "text.secondary" }}
        />
        <BottomNavigationAction
          label={t("catalog")}
          value="catalog"
          icon={<StorefrontIcon />}
          component={Link}
          href="/catalog"
          sx={{ color: activeTab === "catalog" ? "primary.main" : "text.secondary" }}
        />
        <BottomNavigationAction
          label={t("list")}
          value="list"
          icon={<BookmarkIcon />}
          component={Link}
          href="/saved"
          sx={{ color: activeTab === "list" ? "primary.main" : "text.secondary" }}
        />
        <BottomNavigationAction
          label={t("orders")}
          value="orders"
          icon={<ReceiptLongIcon />}
          component={Link}
          href="/orders"
          sx={{ color: activeTab === "orders" ? "primary.main" : "text.secondary" }}
        />
        <BottomNavigationAction
          label={t("account")}
          value="account"
          icon={<PersonIcon />}
          component={Link}
          href="/account"
          sx={{ color: activeTab === "account" ? "primary.main" : "text.secondary" }}
        />
      </BottomNavigation>
    </Paper>
  );
}
