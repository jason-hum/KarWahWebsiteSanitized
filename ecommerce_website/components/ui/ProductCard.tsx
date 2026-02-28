"use client";

import Image from "next/image";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import type { ProductClient } from "@/types/client-product";
import type { ProductReferrer } from "@/types/product-referrer";
import { useEffect, useMemo, useState, useCallback } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toTitleCaseIfAllCaps } from "@/lib/formatting/titleCase";
import SavedButton from "@/components/ui/SavedButton";
import { alpha } from "@mui/material/styles";
import Stack from "@mui/material/Stack";
import { useRouter } from "next/navigation";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import Button from "@mui/material/Button";
import Tooltip from "@mui/material/Tooltip";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import AddShoppingCartRoundedIcon from "@mui/icons-material/AddShoppingCartRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import { useSWRConfig } from "swr";
import { CART_SUMMARY_KEY } from "@/lib/cart/types";
import { constructProductSlug } from "@/lib/formatting/sanitizeUrl";
import Chip from "@mui/material/Chip";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";

// Helpers for normalizing numeric values coming from the product payload.
function parseToNumber(value?: string | number | null) {
  if (value == null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

// Convert dollar amounts to cents for comparisons and math.
function toCents(value?: string | number | null) {
  const parsed = parseToNumber(value);
  if (parsed == null) return null;
  return Math.round(parsed * 100);
}

// Renders a product card with description, pricing, and action controls.
export default function ProductCard({
  product,
  isAuth,
  isSaved = false,
  isSaving = false,
  showSavedButton = false,
  onSavedToggle,
  savedButtonVariant = "save",
  savedRemoveLabel = "Remove",
  showAddToCart = false,
  addToCartLabel = "Add to cart",
  selectOptionsLabel = "Select options",
  addedLabel = "Added",
  addErrorLabel = "Could not add to cart",
  priority = false,
  productReferrer = null,
}: {
  product: ProductClient;
  isAuth: boolean;
  isSaved?: boolean;
  isSaving?: boolean;
  showSavedButton?: boolean;
  onSavedToggle?: () => void;
  savedButtonVariant?: "save" | "remove";
  savedRemoveLabel?: string;
  showAddToCart?: boolean;
  addToCartLabel?: string;
  selectOptionsLabel?: string;
  addedLabel?: string;
  addErrorLabel?: string;
  priority?: boolean;
  productReferrer?: ProductReferrer | null;
}) {
  const locale = useLocale();
  const t = useTranslations("promotions");
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"), { noSsr: true });
  const { mutate } = useSWRConfig();
  const [src, setSrc] = useState(
    product.thumb_url || "/thumbs/no_image_found.webp"
  );
  const [hasImage, setHasImage] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const productSlug = useMemo(
    () => constructProductSlug(product.item_number, product.item_description),
    [product.item_description, product.item_number]
  );
  const baseProductHref = `/products/${productSlug}`;
  const productHref = productReferrer
    ? `${baseProductHref}?ref=${productReferrer}`
    : baseProductHref;

  // On mobile we bypass the catalog modal and do a hard navigation; desktop prefetches.
  const handleClick = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (isMobile) {
      event.preventDefault();
      // Hard navigation avoids the catalog modal intercept on mobile.
      window.location.assign(productHref);
      return;
    }
    // Desktop keeps modal behavior via Next navigation.
    router.prefetch(productHref);
  };

  const basePriceCents = useMemo(
    () => toCents(product.selling_price),
    [product.selling_price]
  );
  const altPriceCents = useMemo(() => {
    if (product.alt_selling_price) return toCents(product.alt_selling_price);
    const factor = parseToNumber(product.alt_factor);
    if (factor != null && basePriceCents != null) {
      return Math.max(0, Math.round(basePriceCents * factor));
    }
    return null;
  }, [product.alt_selling_price, product.alt_factor, basePriceCents]);

  const hasAltOption = Boolean(
    product.alt_selling_unit && altPriceCents != null
  );

  // Relay saved-toggle intent without affecting card-level navigation.
  const handleSavedClick = useCallback(
    (event: ReactMouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      onSavedToggle?.();
    },
    [onSavedToggle]
  );

  // Tickets adding to cart, with guardrails for alternate unit selection.
  const handleAddToCartClick = useCallback(
    async (event: ReactMouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();

      // If user must choose a unit (selling vs alt), send them to the product page
      // (which reuses the quick view UI).
      if (hasAltOption) {
        router.push(productHref);
        return;
      }

      if (addingToCart || justAdded) return;
      setAddingToCart(true);
      try {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ item_number: product.item_number, qty: 1 }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error || addErrorLabel);
        }
        await mutate(CART_SUMMARY_KEY);
        setJustAdded(true);
        window.setTimeout(() => setJustAdded(false), 1400);
      } catch (err) {
        window.alert(err instanceof Error ? err.message : addErrorLabel);
      } finally {
        setAddingToCart(false);
      }
    },
    [
      addErrorLabel,
      addingToCart,
      hasAltOption,
      justAdded,
      mutate,
      product.item_number,
      product.item_description,
      router,
    ]
  );

  // keep the thumbnail synced while paginating through results.
  useEffect(() => {
    setSrc(product.thumb_url || "/thumbs/no_image_found.webp");
    setHasImage(true);
  }, [product.thumb_url, product.item_number]);

  // Helper function to get locale-specific description
  const getProductDescription = (product: ProductClient): string => {
    switch (locale) {
      case "fr":
        return product.desc_fr || product.item_description;
      case "zh":
        return product.desc_zh || product.item_description;
      case "en":
      default:
        return product.desc_en || product.item_description;
    }
  };

  const description = toTitleCaseIfAllCaps(getProductDescription(product));

  const displayPrice = useMemo(() => {
    const n = Number(product.selling_price);
    if (!Number.isFinite(n)) return `$${product.selling_price}`;
    return new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: "CAD",
    }).format(n);
  }, [product.selling_price]);

  const promoPrice = useMemo(() => {
    if (!product.promo_price) return null;
    const n = Number(product.promo_price);
    if (!Number.isFinite(n)) return null;
    return new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: "CAD",
    }).format(n);
  }, [product.promo_price]);

  const brand = useMemo(() => {
    const raw =
      locale === "fr"
        ? product.brand_fr || product.brand_en
        : locale === "zh"
          ? product.brand_zh || product.brand_en
          : product.brand_en;
    return raw || null;
  }, [locale, product.brand_en, product.brand_fr, product.brand_zh]);

  const packageSize = useMemo(() => {
    return locale === "fr"
      ? product.pkg_size_fr
      : locale === "zh"
        ? product.pkg_size_zh
        : product.pkg_size_en;
  }, [locale, product.pkg_size_fr, product.pkg_size_zh, product.pkg_size_en]);

  return (
    <Link
      href={productHref}
      style={{ textDecoration: "none", color: "inherit" }}
      prefetch={false}
      onClick={handleClick}
    >
      {/* Visual card wrapper that handles hover/focus states. */}
      <Card
        sx={{
          display: "flex",
          flexDirection: "row",
          gap: { xs: 1.5, md: 2.25 },
          alignItems: "stretch",
          cursor: "pointer",
          p: { xs: 1.5, md: 1.75 },
          width: "100%",
          mx: "auto",
          position: "relative",
          height: { xs: 105, md: "auto" },
          borderRadius: 2.5,
          border: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
          boxShadow:
            "0 1px 0 rgba(17,24,39,0.04), 0 14px 36px rgba(17,24,39,0.06)",
          transition:
            "transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease",
          "&:hover": {
            transform: "translateY(-1px)",
            boxShadow:
              "0 1px 0 rgba(17,24,39,0.05), 0 20px 60px rgba(17,24,39,0.10)",
            borderColor: (theme) => alpha(theme.palette.primary.main, 0.2),
          },
          "&:focus-within": {
            outline: "3px solid rgba(17,21,60,0.22)",
            outlineOffset: 2,
          },
        }}
      >
        {/* Promo badge floats above the card (top left) */}
        {product.has_promo && (
          <Box
            sx={{
              position: "absolute",
              top: { xs: 8, md: 8 },
              left: { xs: 8, md: 8 },
              zIndex: 2,
            }}
          >
            <Chip
              icon={<LocalOfferIcon sx={{ fontSize: 14 }} />}
              label={t("sale_badge")}
              size="small"
              sx={{
                bgcolor: "error.main",
                color: "white",
                fontWeight: 700,
                fontSize: 11,
                height: 24,
                "& .MuiChip-icon": {
                  color: "white",
                },
              }}
            />
          </Box>
        )}

        {/* Saved state controls float above the card. */}
        {showSavedButton && (
          <Box
            sx={{
              position: "absolute",
              top: { xs: 8, md: 8 },
              right: { xs: 8, md: 8 },
              zIndex: 2,
            }}
          >
            {savedButtonVariant === "remove" ? (
              <Tooltip title={savedRemoveLabel} arrow disableInteractive>
                <span>
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={handleSavedClick}
                    disabled={!onSavedToggle || isSaving}
                    aria-label={savedRemoveLabel}
                    sx={{ p: 0 }}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            ) : (
              <SavedButton
                isSaved={isSaved}
                isSaving={isSaving}
                disabled={!onSavedToggle}
                onClick={() => onSavedToggle?.()}
              />
            )}
          </Box>
        )}
        {/* Thumbnail square and fallback handling */}
        <Box
          sx={{
            width: { xs: 80, md: 104 },
            height: { xs: 80, md: 104 },
            flex: { xs: "0 0 80px", md: "0 0 104px" },
            borderRadius: 1.75,
            bgcolor: "white",
            border: "1px solid",
            borderColor: (theme) => alpha(theme.palette.primary.main, 0.12),
            position: "relative",
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {hasImage ? (
            <Image
              src={src}
              alt={description}
              fill
              style={{ objectFit: "contain" }}
              sizes="(max-width: 900px) 80px, 104px"
              priority={priority}
              loading={priority ? undefined : "lazy"}
              onError={() => {
                setHasImage(false);
                setSrc("/thumbs/no_image_found.webp");
              }}
            />
          ) : (
            <Box
              sx={{
                width: "100%",
                height: "100%",
                bgcolor: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 11,
                color: "grey.600",
                textTransform: "uppercase",
                textAlign: "center",
                px: 1,
              }}
            >
              {/* no image */}
              <Image
                src="/thumbs/no_image_found.webp"
                alt="No image found"
                fill
                style={{ objectFit: "contain" }}
                sizes="(max-width: 900px) 80px, 104px"
                priority={priority}
                loading={priority ? undefined : "lazy"}
              />
            </Box>
          )}
        </Box>

        {/* Description, details, and price stack vertically within the card. */}
        <CardContent
          sx={{
            p: 0,
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "stretch",
            gap: 1,
            minWidth: 0,
            height: "100%",
            position: "relative",
            paddingBottom: 0,
            "&:last-child": {
              paddingBottom: 0,
            },
          }}
        >
          {/* Description block with responsive truncation limits. */}
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: { xs: 600, md: 700 },
                letterSpacing: "-0.01em",
                wordBreak: "break-word",
                overflowWrap: "anywhere",
                display: "-webkit-box",
                WebkitLineClamp: { xs: 3, md: 2 },
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                fontSize: { xs: 13.5, md: 16 },
                lineHeight: { xs: 1.35, md: 1.5 },
                marginBottom: { xs: 0, md: 0.75 },
              }}
            >
              {description}
            </Typography>

            {/* Brand/package metadata visible on desktop. */}
            {isMobile ? null : (
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                sx={{
                  flexWrap: "wrap",
                  rowGap: 0.5,
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    color: "text.secondary",
                    fontVariantNumeric: "tabular-nums",
                    display: { xs: "none", md: "inline" },
                  }}
                >
                  #{product.item_number}
                </Typography>

                {brand && (
                  <>
                    <Box
                      sx={{
                        width: 4,
                        height: 4,
                        borderRadius: "50%",
                        bgcolor: "rgba(100,116,139,0.8)",
                        display: { xs: "none", md: "block" },
                      }}
                    />
                    <Typography
                      variant="caption"
                      sx={{
                        color: "text.secondary",
                        fontSize: { xs: 11, md: 12 },
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        minWidth: 0,
                      }}
                    >
                      {brand}
                    </Typography>
                  </>
                )}

                {packageSize && (
                  <>
                    <Box
                      sx={{
                        width: 4,
                        height: 4,
                        borderRadius: "50%",
                        bgcolor: "rgba(100,116,139,0.8)",
                        display: brand
                          ? "block"
                          : { xs: "none", md: "block" },
                      }}
                    />
                    <Typography
                      variant="caption"
                      sx={{
                        color: "text.secondary",
                        fontSize: { xs: 11, md: 12 },
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        minWidth: 0,
                      }}
                    >
                      {packageSize}
                    </Typography>
                  </>
                )}
              </Stack>
            )}
          </Box>

          {/* Price label shown underneath the description area. */}
          <Box sx={{ mt: "auto" }}>
            {isAuth ? (
              <Box sx={{ paddingBottom: 1 }}>
                {promoPrice ? (
                  <Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 0.25 }}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                          fontSize: { xs: 16, md: 17 },
                          fontVariantNumeric: "tabular-nums",
                          letterSpacing: "-0.01em",
                          whiteSpace: "nowrap",
                          textAlign: "left",
                          color: "error.main",
                        }}
                      >
                        {promoPrice}
                      </Typography>
                      <Chip
                        label={t("promo_badge")}
                        size="small"
                        sx={{
                          height: 16,
                          fontSize: 9,
                          fontWeight: 700,
                          bgcolor: "error.main",
                          color: "white",
                          "& .MuiChip-label": {
                            px: 0.75,
                          },
                        }}
                      />
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 500,
                        fontSize: { xs: 11, md: 12 },
                        fontVariantNumeric: "tabular-nums",
                        letterSpacing: "-0.01em",
                        whiteSpace: "nowrap",
                        textAlign: "left",
                        textDecoration: "line-through",
                        color: "text.secondary",
                      }}
                    >
                      {t("was_price")} {displayPrice}
                    </Typography>
                  </Box>
                ) : (
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 700,
                      fontSize: { xs: 15, md: 16 },
                      fontVariantNumeric: "tabular-nums",
                      letterSpacing: "-0.01em",
                      whiteSpace: "nowrap",
                      textAlign: "left",
                    }}
                  >
                    {displayPrice}
                  </Typography>
                )}
              </Box>
            ) : null}
          </Box>

          {/* Floating add-to-cart controls stay bottom-right of the content area. */}
          {showAddToCart && isAuth && (
            <Box
              sx={{
                position: "absolute",
                bottom: { xs: 0, md: 0 },
                right: { xs: 0, md: 0 },
              }}
            >
              {isMobile ? (
                <Tooltip
                  title={
                    hasAltOption
                      ? selectOptionsLabel
                      : justAdded
                        ? addedLabel
                        : addToCartLabel
                  }
                  arrow
                  disableInteractive
                >
                  <span>
                    <IconButton
                      size="small"
                      color={justAdded ? "primary" : "inherit"}
                      disabled={addingToCart || isSaving}
                      onClick={handleAddToCartClick}
                      aria-label={
                        hasAltOption
                          ? selectOptionsLabel
                          : justAdded
                            ? addedLabel
                            : addToCartLabel
                      }
                      sx={{
                        p: 0.5,
                        borderRadius: 999,
                        border: "1px solid",
                        borderColor: (theme) =>
                          alpha(
                            theme.palette.primary.main,
                            justAdded ? 0.35 : 0.18
                          ),
                        bgcolor: (theme) =>
                          alpha(
                            theme.palette.primary.main,
                            justAdded ? 0.08 : 0.03
                          ),
                      }}
                    >
                      {hasAltOption ? (
                        <TuneRoundedIcon sx={{ fontSize: 18 }} />
                      ) : (
                        <AddShoppingCartRoundedIcon sx={{ fontSize: 18 }} />
                      )}
                    </IconButton>
                  </span>
                </Tooltip>
              ) : (
                <Button
                  variant={justAdded ? "outlined" : "contained"}
                  size="small"
                  disabled={addingToCart || isSaving}
                  onClick={handleAddToCartClick}
                  sx={{
                    minWidth: 0,
                    px: 1.25,
                    height: 30,
                    borderRadius: 999,
                    textTransform: "none",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                  }}
                >
                  {hasAltOption
                    ? selectOptionsLabel
                    : justAdded
                      ? addedLabel
                      : addingToCart
                        ? `${addToCartLabel}…`
                        : addToCartLabel}
                </Button>
              )}
            </Box>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
