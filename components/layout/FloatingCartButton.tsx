"use client";

import { useState, useEffect, useRef } from "react";
import { Link } from "@/i18n/navigation";
import { Fab, Badge, Zoom } from "@mui/material";
import { ShoppingCart as ShoppingCartIcon } from "@mui/icons-material";
import { useTranslations } from "next-intl";
import useSWR from "swr";
import { CART_SUMMARY_KEY, type CartSummary } from "@/lib/cart/types";

async function fetchCartSummary(url: string): Promise<CartSummary> {
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to load cart");
  return res.json();
}

function useScrolledPast(threshold = 100) {
  const [scrolledPast, setScrolledPast] = useState(false);
  const rafId = useRef<number | null>(null);

  useEffect(() => {
    const update = () => {
      rafId.current = null;
      const y = window.scrollY;
      setScrolledPast(y > threshold);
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
  }, [threshold]);

  return scrolledPast;
}

export default function FloatingCartButton({
  isBuyer,
  initialCartCount = 0,
  alwaysShow = false,
}: {
  isBuyer: boolean;
  initialCartCount?: number;
  alwaysShow?: boolean;
}) {
  const scrolledPast = useScrolledPast(40); // Show after scrolling x px
  const t = useTranslations("topbar");

  const { data: cartSummary } = useSWR<CartSummary>(
    isBuyer ? CART_SUMMARY_KEY : null,
    fetchCartSummary,
    {
      fallbackData: isBuyer
        ? { lineItemCount: initialCartCount ?? 0 }
        : undefined,
    }
  );

  const cartCount = isBuyer ? cartSummary?.lineItemCount ?? 0 : 0;
  const displayCartCount = cartCount > 99 ? 99 : cartCount;

  // Only show if:
  // 1. User is a buyer
  // 2. Cart has items
  // 3. User has scrolled past threshold OR alwaysShow is true
  const shouldShow = isBuyer && cartCount > 0 && (alwaysShow || scrolledPast);

  return (
    <Zoom in={shouldShow} unmountOnExit>
      <Fab
        component={Link}
        href="/cart"
        color="primary"
        aria-label={t("cart")}
        sx={(theme) => ({
          position: "fixed",
          bottom: 80, // 64px (bottom nav) + 16px spacing
          right: 16,
          zIndex: theme.zIndex.speedDial,
          display: { xs: "flex", md: "none" }, // Mobile only
          boxShadow: theme.shadows[6],
          "&:hover": {
            boxShadow: theme.shadows[12],
            transform: "scale(1.05)",
          },
          transition: "transform 200ms ease, box-shadow 200ms ease",
        })}
      >
        <Badge
          badgeContent={displayCartCount}
          max={99}
          color="error"
          sx={{
            "& .MuiBadge-badge": {
              right: -3,
              top: 3,
              border: (theme) => `2px solid ${theme.palette.background.paper}`,
              padding: "0 4px",
              minWidth: 20,
              height: 20,
              fontSize: "0.7rem",
              fontWeight: 700,
            },
          }}
        >
          <ShoppingCartIcon />
        </Badge>
      </Fab>
    </Zoom>
  );
}
