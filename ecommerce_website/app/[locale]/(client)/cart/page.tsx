"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import ShoppingCartCheckoutIcon from "@mui/icons-material/ShoppingCartCheckout";
import CloseIcon from "@mui/icons-material/Close";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { useSWRConfig } from "swr";
import { CART_SUMMARY_KEY } from "@/lib/cart/types";
import {
  getAvailabilitySummary,
  getItemAvailabilityLabel,
  isItemLimited,
  isItemUnavailable,
} from "@/lib/cart/availability";
import { constructProductSlug } from "@/lib/formatting/sanitizeUrl";
import { useSiteAssets } from "@/components/site-assets/SiteAssetProvider";
import AvailablePromotions from "@/components/cart/AvailablePromotions";

type CartItem = {
  id: string;
  item_number: string;
  qty: number;
  unitPriceSnapshotCents?: number | null;
  item_description_snap?: string | null;
  uom_snap?: string | null;
  item?: {
    selling_price?: number | string | null;
    desc_en?: string | null;
    desc_fr?: string | null;
    desc_zh?: string | null;
    thumb_url?: string | null;
    photo_file?: string | null;
  };
  availableQty?: number | null;
  isAvailable?: boolean;
};

type CartTotals = {
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  discountCents?: number;
  totalAfterDiscount?: number;
};

type CartResponse = {
  cartId?: string;
  items: CartItem[];
  totals: CartTotals;
  appliedPromo?: string | null;
};

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format((cents ?? 0) / 100);
}

function toUnitCents(item: CartItem) {
  if (item.unitPriceSnapshotCents != null) return item.unitPriceSnapshotCents;
  const raw = item.item?.selling_price;
  const asNumber = typeof raw === "string" ? Number(raw) : raw ?? 0;
  return Math.round(asNumber * 100);
}

function productLabel(item: CartItem, locale: string) {
  const localized =
    locale === "fr"
      ? item.item?.desc_fr
      : locale === "zh"
        ? item.item?.desc_zh
        : item.item?.desc_en;
  return localized || item.item_description_snap || item.item_number;
}

function productImageSrc(item: CartItem) {
  return item.item?.thumb_url || "/thumbs/no_image_found.webp";
}

export default function CartPage() {
  const t = useTranslations("cart");
  const tCheckout = useTranslations("checkout");
  const { logoPaths } = useSiteAssets();

  // Hide number input spinners globally for this component
  React.useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      input[type="number"]::-webkit-outer-spin-button,
      input[type="number"]::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }
      input[type="number"] {
        -moz-appearance: textfield;
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);
  const router = useRouter();
  const locale = useLocale();
  const { mutate } = useSWRConfig();

  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);
  const [totals, setTotals] = useState<CartTotals>({ subtotalCents: 0, taxCents: 0, totalCents: 0 });
  const [error, setError] = useState<string | null>(null);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [qtyDrafts, setQtyDrafts] = useState<Record<string, string>>({});
  const [removingIds, setRemovingIds] = useState<Record<string, boolean>>({});
  const [undoInfo, setUndoInfo] = useState<{ item_number: string; qty: number; label: string; timer?: number } | null>(null);
  const [qtyErrors, setQtyErrors] = useState<Record<string, string>>({});
  const [promoRemovedMessage, setPromoRemovedMessage] = useState<string | null>(null);

  const syncCartSummary = useCallback(
    (nextItems?: CartItem[]) => {
      void mutate(
        CART_SUMMARY_KEY,
        { lineItemCount: nextItems?.length ?? 0 },
        { revalidate: false }
      );
    },
    [mutate]
  );

  const loadCart = useCallback(async (previousPromo?: string | null) => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.status === 401) {
        setUnauthorized(true);
        return null;
      }

      const data: CartResponse = await res.json();
      
      // Detect if promo was automatically removed
      if (previousPromo && !data.appliedPromo) {
        setPromoRemovedMessage(t("promo.auto_removed") || "Promotion code was automatically removed as it no longer applies.");
        setTimeout(() => setPromoRemovedMessage(null), 8000);
      }
      
      setItems(data.items || []);
      setTotals(data.totals || { subtotalCents: 0, taxCents: 0, totalCents: 0 });
      setAppliedPromo(data.appliedPromo || null);
      setQtyDrafts(
        (data.items || []).reduce<Record<string, string>>((acc, it) => {
          acc[it.id] = String(it.qty ?? 1);
          return acc;
        }, {})
      );
      syncCartSummary(data.items || []);
      return data;
    } catch {
      setError(t("error"));
      return null;
    } finally {
      setLoading(false);
      setActionLoading(false);
    }
  }, [syncCartSummary, t]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const handleUpdateQty = async (itemId: string, qty: number) => {
    if (!Number.isFinite(qty)) return;
    const previousPromo = appliedPromo;
    setActionLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, qty }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || t("error"));
      }
      await loadCart(previousPromo);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error"));
      setActionLoading(false);
    }
  };

  const handleDelete = async (itemId: string) => {
    const target = items.find((it) => it.id === itemId);
    if (target && !removingIds[itemId]) {
      setRemovingIds((prev) => ({ ...prev, [itemId]: true }));
      if (undoInfo?.timer) window.clearTimeout(undoInfo.timer);
      const timer = window.setTimeout(() => setUndoInfo(null), 6000);
      setUndoInfo({
        item_number: target.item_number,
        qty: target.qty,
        label: productLabel(target, locale),
        timer,
      });
    }

    const previousPromo = appliedPromo;
    setActionLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/cart", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || t("error"));
      }
      await loadCart(previousPromo);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error"));
      setActionLoading(false);
    }
  };

  const handleApplyPromo = async (code?: string) => {
    const codeToApply = code || promoCode.trim();
    
    if (!codeToApply) {
      setError(t("promo.invalid"));
      return;
    }

    setActionLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/cart/promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ promoCode: codeToApply }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || t("promo.invalid"));
      }

      const data: CartResponse = await res.json();
      setItems(data.items || []);
      setTotals(data.totals || { subtotalCents: 0, taxCents: 0, totalCents: 0 });
      setAppliedPromo(data.appliedPromo || null);
      syncCartSummary(data.items || []);
      setPromoCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("promo.invalid"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemovePromo = async () => {
    setActionLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/cart/promo", {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || t("general"));
      }

      const data: CartResponse = await res.json();
      setItems(data.items || []);
      setTotals(data.totals || { subtotalCents: 0, taxCents: 0, totalCents: 0 });
      setAppliedPromo(data.appliedPromo || null);
      syncCartSummary(data.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("general"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckout = async () => {
    setActionLoading(true);
    setError(null);
    setQtyErrors({});
    
    // Validate all quantities
    const errors: Record<string, string> = {};
    for (const item of items) {
      const draftQty = qtyDrafts[item.id] || "";
      const numQty = Number(draftQty);
      
      if (draftQty === "" || !Number.isFinite(numQty) || numQty < 1) {
        errors[item.id] = t("invalid_quantity") || "Invalid quantity";
      }
    }
    
    if (Object.keys(errors).length > 0) {
      setQtyErrors(errors);
      setError(t("fix_quantities") || "Please fix invalid quantities before checkout");
      setActionLoading(false);
      return;
    }
    
    const refreshed = await loadCart();
    if (!refreshed?.items?.length) {
      setError(t("empty"));
      setActionLoading(false);
      return;
    }
    setActionLoading(false);
    router.push("/checkout");
  };

  const finalTotals = useMemo(() => {
    return {
      ...totals,
      totalAfterDiscount: totals.totalAfterDiscount ?? totals.totalCents,
      discountCents: totals.discountCents ?? 0,
    };
  }, [totals]);

  const availabilitySummary = getAvailabilitySummary(items);
  const { hasUnavailable, hasLimited } = availabilitySummary;

  if (loading) {
    return (
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 320 }}>
        <Box
          sx={{
            position: "relative",
            width: 120,
            height: 120,
            animation: "logoPulse 1.35s ease-in-out infinite",
            "@keyframes logoPulse": {
              "0%": { transform: "scale(0.92)", opacity: 0.65 },
              "50%": { transform: "scale(1.05)", opacity: 1 },
              "100%": { transform: "scale(0.92)", opacity: 0.65 },
            },
          }}
        >
          <Image
            src={logoPaths.normal}
            alt={t("loading")}
            fill
            sizes="120px"
            priority
            style={{ objectFit: "contain" }}
          />
        </Box>
      </Box>
    );
  }

  if (unauthorized) {
    return (
      <Card sx={{ maxWidth: 720, mx: "auto", mt: 4 }}>
        <CardContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <Typography variant="h6">{t("login_required")}</Typography>
          <Button component={Link} href="/login" variant="contained">
            {t("go_to_login")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Box sx={{ maxWidth: 960, mx: "auto", mt: 4, px: { xs: 2, sm: 3 }, paddingLeft: { xs: 0, md: "auto" }, paddingRight: { xs: 0, md: "auto" } }}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 700 }}>
        {t("title")}
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {promoRemovedMessage && (
        <Alert severity="warning" sx={{ mb: 2 }} onClose={() => setPromoRemovedMessage(null)}>
          {promoRemovedMessage}
        </Alert>
      )}

      {!items.length ? (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="body1">{t("empty")}</Typography>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={2}>
          {hasUnavailable && (
            <Alert severity="error">
              {tCheckout("availability.cartUnavailable")}
            </Alert>
          )}
          {!hasUnavailable && hasLimited && (
            <Alert severity="warning">
              {tCheckout("availability.cartLimited")}
            </Alert>
          )}
          <Card variant="outlined">
            <CardContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {t("items")}
              </Typography>

              <Divider />

              <Stack spacing={{ xs: 1.25, md: 1.5 }}>
                {items.map((item) => {
                  const unitCents = toUnitCents(item);
                  const lineTotal = unitCents * (item.qty ?? 0);
                  const label = productLabel(item, locale);
                  const draftQty = qtyDrafts[item.id] ?? item.qty;
                  const isRemoving = removingIds[item.id];
                  const secondary = [item.uom_snap, `SKU ${item.item_number}`]
                    .filter(Boolean)
                    .join(" • ");
                  const availabilityLabel = getItemAvailabilityLabel(item, tCheckout);
                  const availabilityColor = isItemUnavailable(item)
                    ? "error.main"
                    : isItemLimited(item)
                      ? "warning.main"
                      : undefined;

                  return (
                    <Box
                      key={item.id}
                      sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "56px 1fr auto", sm: "72px 1fr auto auto auto" },
                        gridTemplateAreas: {
                          xs: `"thumb info qty" "thumb subtotal remove"`,
                          sm: `"thumb info qty subtotal remove"`,
                        },
                        alignItems: "start",
                        columnGap: { xs: 0.75, sm: 2 },
                        rowGap: { xs: 0.5, sm: 1.25 },
                        opacity: isRemoving ? 0 : 1,
                        maxHeight: isRemoving ? 0 : { xs: 150, sm: 220 },
                        overflow: "hidden",
                        transition: "opacity 200ms ease, max-height 200ms ease, margin 200ms ease",
                        marginTop: isRemoving ? 0 : 0.5,
                        marginBottom: isRemoving ? 0 : 0.5,
                        p: { xs: 1, sm: 0 },
                        borderRadius: { xs: 1, sm: 0 },
                        "&:hover": {
                          bgcolor: "grey.50",
                        },
                      }}
                    >
                      <Box
                        component={Link}
                        href={`/products/${constructProductSlug(item.item_number, item.item_description_snap || item.item_number)}`}
                        sx={{
                          gridArea: "thumb",
                          width: { xs: 56, sm: 72 },
                          height: { xs: "100%", sm: 72 },
                          minHeight: { xs: 64, sm: 72 },
                          position: "relative",
                          flexShrink: 0,
                          borderRadius: 1,
                          overflow: "hidden",
                          bgcolor: "grey.100",
                          textDecoration: "none",
                        }}
                      >
                        <Image
                          src={productImageSrc(item)}
                          alt={label}
                          fill
                          sizes="(max-width: 600px) 56px, 72px"
                          style={{ objectFit: "contain" }}
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = "/thumbs/no_image_found.webp";
                          }}
                        />
                      </Box>

                      <Box sx={{ gridArea: "info", minWidth: 0, alignSelf: { xs: "start", sm: "center" }, overflow: "hidden", pt: { xs: 0.25, sm: 0 } }}>
                        <Typography
                          component={Link}
                          href={`/products/${constructProductSlug(item.item_number, item.item_description_snap || item.item_number)}`}
                          sx={{ 
                            fontWeight: 600, 
                            textDecoration: "none", 
                            color: "inherit",
                            fontSize: { xs: 13, sm: 16 },
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            display: "-webkit-box",
                            WebkitLineClamp: { xs: 1, sm: 2 },
                            WebkitBoxOrient: "vertical",
                            lineHeight: { xs: 1.3, sm: 1.4 },
                            mb: { xs: 0.25, sm: 0.5 },
                          }}
                        >
                          {label}
                        </Typography>
                        <Typography 
                          variant="body2" 
                          color="text.secondary"
                          sx={{
                            fontSize: { xs: 10, sm: 12 },
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {secondary}
                        </Typography>
                        {availabilityLabel && (
                          <Typography 
                            variant="caption" 
                            sx={{ 
                              mt: { xs: 0.25, sm: 0.5 }, 
                              fontWeight: 600, 
                              color: availabilityColor,
                              fontSize: { xs: 10, sm: 11 },
                              display: "block",
                            }}
                          >
                            {availabilityLabel}
                          </Typography>
                        )}
                      </Box>

                      <Box sx={{ gridArea: "qty", display: "flex", flexDirection: "column", alignItems: { xs: "flex-end", sm: "center" }, justifyContent: { xs: "flex-start", sm: "center" }, minHeight: { xs: 48, sm: 40 }, alignSelf: { xs: "start", sm: "center" } }}>
                        <Box
                          className="parent"
                          sx={{
                            position: "relative",
                            display: "inline-flex",
                            flexDirection: { xs: "column", sm: "row" },
                            alignItems: "center",
                            justifyContent: "center",
                            minWidth: { xs: 24, sm: 48 },
                            width: { xs: 24, sm: "auto" },
                            height: { xs: 48, sm: 32 },
                            borderRadius: { xs: 0.75, sm: 1 },
                            transition: "all 0.2s ease",
                            "&:hover, &:focus-within": {
                              outline: "1px solid",
                              outlineColor: qtyErrors[item.id] ? "error.main" : "divider",
                              bgcolor: "grey.50",
                            },
                            ...(qtyErrors[item.id] && {
                              outline: "1px solid",
                              outlineColor: "error.main",
                            }),
                          }}
                        >
                          <input
                            type="number"
                            min="1"
                            value={draftQty}
                            onChange={(e) => {
                              setQtyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }));
                              if (qtyErrors[item.id]) {
                                setQtyErrors((prev) => {
                                  const next = { ...prev };
                                  delete next[item.id];
                                  return next;
                                });
                              }
                            }}
                            onBlur={(e) => {
                              const val = e.target.value.trim();
                              const numQty = Number(val);
                              
                              if (val === "" || !Number.isFinite(numQty) || numQty < 1) {
                                // Don't update the API, just keep the draft value
                                return;
                              }
                              
                              const validQty = Math.max(1, Math.floor(numQty));
                              setQtyDrafts((prev) => ({ ...prev, [item.id]: String(validQty) }));
                              handleUpdateQty(item.id, validQty);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.currentTarget.blur();
                              }
                            }}
                            style={{
                              width: '100%',
                              height: '100%',
                              border: 'none',
                              background: 'transparent',
                              textAlign: 'center',
                              fontSize: window.innerWidth < 600 ? '11px' : '14px',
                              fontWeight: '500',
                              outline: 'none',
                              padding: window.innerWidth < 600 ? '12px 0' : '0 18px',
                            }}
                          />

                          {/* Increment button (on top for mobile, on right for desktop) */}
                          <Box
                            onClick={(e) => {
                              e.stopPropagation();
                              if (actionLoading) return;
                              const currentQty = Number(draftQty) || 0;
                              const next = currentQty + 1;
                              setQtyDrafts((prev) => ({ ...prev, [item.id]: String(next) }));
                              handleUpdateQty(item.id, next);
                              if (qtyErrors[item.id]) {
                                setQtyErrors((prev) => {
                                  const nextErrors = { ...prev };
                                  delete nextErrors[item.id];
                                  return nextErrors;
                                });
                              }
                            }}
                            sx={{
                              position: "absolute",
                              right: { xs: "50%", sm: 2 },
                              top: { xs: 0.5, sm: "50%" },
                              transform: { xs: "translateX(50%)", sm: "translateY(-50%)" },
                              width: { xs: 12, sm: 16 },
                              height: { xs: 12, sm: 16 },
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: "50%",
                              opacity: 0,
                              transition: "opacity 0.2s ease",
                              cursor: "pointer",
                              bgcolor: "grey.200",
                              zIndex: 1,
                              "&:hover": {
                                bgcolor: "grey.300",
                              },
                              ".parent:hover &": {
                                opacity: 1,
                              },
                              ".parent:focus-within &": {
                                opacity: 1,
                              },
                            }}
                            className="increment-btn"
                          >
                            <Typography variant="caption" sx={{ fontSize: { xs: "0.6rem", sm: "0.75rem" }, lineHeight: 1 }}>
                              +
                            </Typography>
                          </Box>

                          {/* Decrement button (on bottom for mobile, on left for desktop) */}
                          <Box
                            onClick={(e) => {
                              e.stopPropagation();
                              if (actionLoading) return;
                              const currentQty = Number(draftQty) || 0;
                              const next = Math.max(1, currentQty - 1);
                              setQtyDrafts((prev) => ({ ...prev, [item.id]: String(next) }));
                              handleUpdateQty(item.id, next);
                              if (qtyErrors[item.id]) {
                                setQtyErrors((prev) => {
                                  const nextErrors = { ...prev };
                                  delete nextErrors[item.id];
                                  return nextErrors;
                                });
                              }
                            }}
                            sx={{
                              position: "absolute",
                              left: { xs: "50%", sm: 2 },
                              bottom: { xs: 0.5, sm: "auto" },
                              top: { xs: "auto", sm: "50%" },
                              transform: { xs: "translateX(-50%)", sm: "translateY(-50%)" },
                              width: { xs: 12, sm: 16 },
                              height: { xs: 12, sm: 16 },
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: "50%",
                              opacity: 0,
                              transition: "opacity 0.2s ease",
                              cursor: "pointer",
                              bgcolor: "grey.200",
                              zIndex: 1,
                              "&:hover": {
                                bgcolor: "grey.300",
                              },
                              ".parent:hover &": {
                                opacity: 1,
                              },
                              ".parent:focus-within &": {
                                opacity: 1,
                              },
                            }}
                            className="decrement-btn"
                          >
                            <Typography variant="caption" sx={{ fontSize: { xs: "0.6rem", sm: "0.75rem" }, lineHeight: 1 }}>
                              −
                            </Typography>
                          </Box>
                        </Box>
                        {qtyErrors[item.id] && (
                          <Typography variant="caption" color="error" sx={{ fontSize: { xs: 9, sm: 10 }, mt: 0.25 }}>
                            {qtyErrors[item.id]}
                          </Typography>
                        )}
                      </Box>

                      <Box sx={{ gridArea: "subtotal", textAlign: "left", alignSelf: { xs: "end", sm: "center" }, pl: { xs: 0, sm: 0 }, pb: { xs: 0.25, sm: 0 } }}>
                        <Typography 
                          variant="subtitle1" 
                          sx={{ 
                            fontWeight: 600,
                            fontSize: { xs: 13, sm: 16 },
                          }}
                        >
                          {formatCurrency(lineTotal)}
                        </Typography>
                      </Box>

                      <Button
                        variant="text"
                        size="small"
                        disabled={actionLoading}
                        onClick={() => handleDelete(item.id)}
                        sx={(theme) => ({
                          gridArea: "remove",
                          alignSelf: { xs: "end", sm: "center" },
                          color: theme.palette.text.secondary,
                          opacity: 0.75,
                          justifySelf: "end",
                          minWidth: 0,
                          padding: { xs: "2px 4px", sm: "4px 6px" },
                          mb: { xs: 0.25, sm: 0 },
                          "&:hover": {
                            color: theme.palette.error.main,
                            opacity: 1,
                          },
                        })}
                      >
                        <CloseIcon sx={{ fontSize: { xs: 16, sm: 20 } }} />
                      </Button>
                    </Box>
                  );
                })}
              </Stack>
            </CardContent>
          </Card>

          {/* Available Promotions */}
          <AvailablePromotions
            cartItemNumbers={items.map((item) => item.item_number)}
            subtotalCents={totals.subtotalCents}
            appliedPromo={appliedPromo}
            onApplyPromo={handleApplyPromo}
          />

          <Card variant="outlined">
            <CardContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <LocalOfferIcon fontSize="small" color="primary" />
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {t("promo.label")}
                </Typography>
              </Box>

              {appliedPromo ? (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: 1, bgcolor: "success.light", borderRadius: 1 }}>
                  <LocalOfferIcon fontSize="small" color="success" />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {t("promo.applied", { code: appliedPromo })}
                  </Typography>
                  <Button
                    size="small"
                    variant="text"
                    onClick={handleRemovePromo}
                    disabled={actionLoading}
                    sx={{ ml: "auto", color: "success.contrastText", "&:hover": { color: "error.main" } }}
                  >
                    <CloseIcon fontSize="small" />
                  </Button>
                </Box>
              ) : (
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                  <TextField
                    fullWidth
                    placeholder={t("promo.placeholder")}
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    size="small"
                  />
                  <Button variant="contained" onClick={() => handleApplyPromo()} disabled={actionLoading} sx={{ minWidth: 140 }}>
                    {t("promo.apply")}
                  </Button>
                </Stack>
              )}
            </CardContent>
          </Card>

          <Card variant="outlined" sx={{ mb: 1.5 }}>
            <CardContent sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {t("summary.title")}
              </Typography>

              <Box sx={{ display: "flex", justifyContent: "space-between", color: "text.secondary" }}>
                <Typography>{t("summary.subtotal")}</Typography>
                <Typography className="total-animate">{formatCurrency(totals.subtotalCents)}</Typography>
              </Box>

              {finalTotals.discountCents > 0 && (
                <Box sx={{ display: "flex", justifyContent: "space-between", color: "success.main", fontWeight: 600 }}>
                  <Typography>{t("summary.discount")}</Typography>
                  <Typography>-{formatCurrency(finalTotals.discountCents)}</Typography>
                </Box>
              )}

              <Box sx={{ display: "flex", justifyContent: "space-between", color: "text.secondary" }}>
                <Typography>{t("summary.tax")}</Typography>
                <Typography className="total-animate">{formatCurrency(finalTotals.taxCents)}</Typography>
              </Box>

              <Divider />

              <Box sx={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
                <Typography>{t("summary.total")}</Typography>
                <Typography className="total-animate">{formatCurrency(finalTotals.totalAfterDiscount)}</Typography>
              </Box>

          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 400 }}>
            {t("summary.note")}
          </Typography>

              <Button
                startIcon={<ShoppingCartCheckoutIcon />}
                variant="contained"
                fullWidth
                size="large"
                sx={{ mt: 1 }}
                disabled={!items.length || actionLoading}
                onClick={handleCheckout}
              >
                {t("checkout")}
              </Button>
            </CardContent>
          </Card>
        </Stack>
      )}
    </Box>
  );
}
