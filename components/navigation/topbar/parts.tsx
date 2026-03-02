"use client";

import { Link } from "@/i18n/navigation";
import { locales, type Locale } from "@/i18n/config";

import Button from "@mui/material/Button";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import Badge from "@mui/material/Badge";

import AccountCircle from "@mui/icons-material/AccountCircle";
import LanguageIcon from "@mui/icons-material/Language";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";

import { memo, useState } from "react";
import type { ReactNode } from "react";

import {
  cartBadgeSx,
  cartButtonSx,
  languageButtonSx,
  languageMenuItemSx,
  loginButtonSx,
  navButtonSx,
} from "./styles";

export function localeLabel(l: Locale) {
  const up = l.toUpperCase();
  if (up === "ZH") return "中文";
  return up;
}

export const LanguageMenu = memo(function LanguageMenu({
  current,
  onChange,
  compact = false,
  isScrolled = true,
}: {
  current: Locale;
  onChange: (l: Locale) => void;
  compact?: boolean;
  isScrolled?: boolean;
}) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  return (
    <>
      <Tooltip title={compact ? localeLabel(current) : "language"}>
        <Button
          size={compact ? "small" : "medium"}
          onClick={(e) => setAnchorEl(e.currentTarget)}
          aria-label="language"
          aria-controls={open ? "language-menu" : undefined}
          aria-haspopup="true"
          aria-expanded={open ? "true" : undefined}
          color="inherit"
          startIcon={<LanguageIcon fontSize={compact ? "small" : "medium"} />}
          sx={languageButtonSx(isScrolled, compact)}
        >
          {localeLabel(current)}
        </Button>
      </Tooltip>

      <Menu
        id="language-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        {locales.map((l) => {
          const selected = l === current;
          return (
            <MenuItem
              key={l}
              selected={selected}
              onClick={() => {
                setAnchorEl(null);
                onChange(l);
              }}
              sx={languageMenuItemSx(selected)}
            >
              {localeLabel(l)}
            </MenuItem>
          );
        })}
      </Menu>
    </>
  );
});

export const LoginButton = memo(function LoginButton({
  fullWidth = false,
  label,
  href,
  isScrolled,
}: {
  fullWidth?: boolean;
  label: string;
  href: string;
  isScrolled: boolean;
}) {
  return (
    <Button
      component={Link}
      href={href}
      variant="contained"
      color="primary"
      fullWidth={fullWidth}
      startIcon={<AccountCircle />}
      sx={loginButtonSx(isScrolled)}
    >
      {label}
    </Button>
  );
});

export const CartButton = memo(function CartButton({
  fullWidth = false,
  label,
  cartCount,
  isScrolled,
}: {
  fullWidth?: boolean;
  label: string;
  cartCount?: number;
  isScrolled: boolean;
}) {
  const displayCartCount = cartCount ? Math.min(cartCount, 99) : 0;
  const badgeKey = `cart-badge-${cartCount ?? 0}`;

  return (
    <Button
      component={Link}
      href="/cart"
      variant="text"
      color="primary"
      data-cart-target="true"
      fullWidth={fullWidth}
      startIcon={
        <Badge
          key={badgeKey}
          badgeContent={displayCartCount}
          max={99}
          overlap="circular"
          invisible={displayCartCount <= 0}
          anchorOrigin={{ vertical: "top", horizontal: "right" }}
          sx={cartBadgeSx}
        >
          <ShoppingCartOutlinedIcon />
        </Badge>
      }
      sx={cartButtonSx(isScrolled)}
    >
      {label}
    </Button>
  );
});

export const NavButton = memo(function NavButton({
  href,
  children,
  active,
  isScrolled,
}: {
  href: string;
  children: ReactNode;
  active: boolean;
  isScrolled: boolean;
}) {
  return (
    <Button
      component={Link}
      href={href}
      color="inherit"
      sx={navButtonSx(isScrolled, active)}
    >
      {children}
    </Button>
  );
});
