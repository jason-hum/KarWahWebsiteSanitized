"use client";

import Image from "next/image";
import { Link } from "@/i18n/navigation";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Badge from "@mui/material/Badge";

import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";

import { cartBadgeSx, logoLinkSx } from "./styles";

export default function TopbarMobile({
  logoSrc,
  isScrolled,
  isBuyer,
  cartCount,
  tTopbar,
}: {
  logoSrc: string;
  isScrolled: boolean;
  isBuyer: boolean;
  cartCount: number;
  tTopbar: (key: string) => string;
}) {
  const displayCartCount = cartCount > 99 ? 99 : cartCount;

  return (
    <>
      {/* Mobile left cluster - small logo */}
      <Box
        sx={{
          display: { xs: "flex", md: "none" },
          alignItems: "center",
          minWidth: 0,
          flexShrink: 0,
        }}
      >
        <Box component={Link} href="/" sx={logoLinkSx}>
          <Image src={logoSrc} alt="logo" width={80} height={20} />
        </Box>
      </Box>

      {/* Mobile actions - minimal: cart only */}
      <Box
        sx={{
          display: { xs: "flex", md: "none" },
          alignItems: "center",
          gap: 0.5,
          ml: "auto",
        }}
      >
        {isBuyer && (
          <Tooltip title={tTopbar("cart")}>
            <IconButton
              component={Link}
              href="/cart"
              color="inherit"
              size="small"
              data-cart-target="true"
              sx={(theme) => ({
                color: isScrolled
                  ? theme.palette.primary.main
                  : theme.palette.common.white,
              })}
            >
              <Badge
                key={`mobile-cart-badge-${cartCount}`}
                badgeContent={displayCartCount}
                max={99}
                overlap="circular"
                invisible={displayCartCount <= 0}
                anchorOrigin={{ vertical: "top", horizontal: "right" }}
                sx={cartBadgeSx}
              >
                <ShoppingCartOutlinedIcon />
              </Badge>
            </IconButton>
          </Tooltip>
        )}
      </Box>
    </>
  );
}
