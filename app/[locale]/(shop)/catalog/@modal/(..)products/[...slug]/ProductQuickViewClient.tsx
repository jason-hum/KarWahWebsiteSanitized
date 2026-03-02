"use client";

import Dialog from "@mui/material/Dialog";
import Container from "@mui/material/Container";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Alert from "@mui/material/Alert";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select, { SelectChangeEvent } from "@mui/material/Select";
import type { ProductClient } from "@/types/client-product";
import type { ProductReferrer } from "@/types/product-referrer";
import { useTranslations } from "next-intl";
import { useLocale } from "next-intl";
import { useSWRConfig } from "swr";
import { CART_SUMMARY_KEY, type CartSummary } from "@/lib/cart/types";
import { useProductFavorites } from "@/components/favorites/useProductFavorites";

type UnitSelection = "selling" | "alt";

type AddToCartPayload = {
  item_number: string;
  qty: number;
  unitSelection: UnitSelection;
};

function parseToNumber(value?: string | number | null) {
  if (value == null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toCents(value?: string | number | null) {
  const parsed = parseToNumber(value);
  if (parsed == null) return null;
  return Math.round(parsed * 100);
}

function getAltPriceCents(
  product: ProductClient,
  basePriceCents: number | null
) {
  if (product.alt_selling_price) {
    return toCents(product.alt_selling_price);
  }

  if (product.alt_factor && basePriceCents != null) {
    const factor = parseToNumber(product.alt_factor);
    if (factor != null) {
      return Math.max(0, Math.round(basePriceCents * factor));
    }
  }

  return null;
}

export default function ProductQuickViewClient({
  slug,
  product,
  isAuth,
  variant = "modal",
  referrer,
}: {
  slug: string;
  product: ProductClient | null;
  isAuth: boolean;
  variant?: "modal" | "page";
  referrer?: ProductReferrer | null;
}) {
  const router = useRouter();
  const locale = useLocale();
  const theme = useTheme();
  const isMobileBreakpoint = useMediaQuery(theme.breakpoints.down("md"), {
    noSsr: true,
  });

  // Prefer CDN/public images before thumbnails
  const getLegacyPublicUrl = (p: ProductClient): string => {
    const base = (p.photo_file || "").replace(/\.[^/.]+$/, "");
    return `/product_photos/${base || p.item_number}.jpg`;
  };

  const getImageCandidates = (p: ProductClient | null): string[] => {
    if (!p) return [`/product_photos/${slug}.jpg`];
    const urls: string[] = [];
    const seen = new Set<string>();

    for (const img of p.images || []) {
      if (img.publicUrl && !seen.has(img.publicUrl)) {
        urls.push(img.publicUrl);
        seen.add(img.publicUrl);
      }
    }

    const legacyUrl = getLegacyPublicUrl(p);
    if (!seen.has(legacyUrl)) {
      urls.push(legacyUrl);
      seen.add(legacyUrl);
    }

    if (
      p.thumb_url &&
      p.thumb_url !== "/thumbs/no_image_found.webp" &&
      !seen.has(p.thumb_url)
    ) {
      urls.push(p.thumb_url);
    }

    return urls.length > 0 ? urls : ["/thumbs/no_image_found.webp"];
  };

  const getImageUrl = (p: ProductClient | null): string =>
    getImageCandidates(p)[0];

  const [src, setSrc] = useState(getImageUrl(product));
  const [qty, setQty] = useState<string>("1");
  const [unitSelection, setUnitSelection] = useState<UnitSelection>("selling");
  const t = useTranslations("catalog.quick_view");
  const tCatalog = useTranslations("catalog");
  const [referrerPage, setReferrerPage] = useState<ProductReferrer | null>(
    referrer ?? null
  );
  const loginToAddToCartLabel = t("login_to_add_to_cart");
  const productId = product?.item_number ?? slug;
  const productIds = useMemo(() => (productId ? [productId] : []), [productId]);
  const { statusMap, savingMap, toggleFavorite } = useProductFavorites(
    productIds,
    {
      enabled: isAuth,
    }
  );
  const isSaved = Boolean(productId && statusMap[productId]);
  const isSaving = Boolean(productId && savingMap[productId]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const { mutate } = useSWRConfig();

  const handleSaveToggle = useCallback(async () => {
    if (!productId) return;
    if (!isAuth) {
      window.alert(t("login_to_save"));
      return;
    }

    try {
      await toggleFavorite(productId);
    } catch {
      window.alert(t("save_error"));
    }
  }, [isAuth, productId, t, toggleFavorite]);

  const SaveIcon = isSaved ? BookmarkIcon : BookmarkBorderIcon;
  const saveLabel = isSaved ? t("saved") : t("save");
  const isModal = variant === "modal";
  const shouldRedirectToPage = isModal && isMobileBreakpoint;

  useEffect(() => {
    if (shouldRedirectToPage) {
      router.replace(`/products/${slug}`);
    }
  }, [router, shouldRedirectToPage, slug]);

  useEffect(() => {
    if (referrer) {
      setReferrerPage(referrer);
      return;
    }

    if (variant !== "page") return;
    if (typeof document === "undefined") return;

    const rawReferrer = document.referrer;
    if (!rawReferrer) {
      setReferrerPage(null);
      return;
    }

    let pathname: string;
    try {
      pathname = new URL(rawReferrer).pathname.toLowerCase();
    } catch {
      pathname = rawReferrer.toLowerCase();
    }

    if (pathname.includes("/promotions")) {
      setReferrerPage("promotions");
    } else if (pathname.includes("/catalog")) {
      setReferrerPage("catalog");
    } else {
      setReferrerPage(null);
    }
  }, [variant, referrer]);

  const showModal = isModal && !isMobileBreakpoint;
  const showBackButton = variant === "page";
  const fallbackBackLabel = t("back");
  const backLabel =
    referrerPage === "promotions"
      ? tCatalog("title") || fallbackBackLabel
      : referrerPage === "catalog"
        ? tCatalog("title") || fallbackBackLabel
        : fallbackBackLabel;
  const handleLoginCtaClick = useCallback(() => {
    router.push(`/${locale}/login`);
  }, [locale, router]);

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

  // Helper function to get locale-specific category
  const getProductCategory = (product: ProductClient): string | null => {
    switch (locale) {
      case "fr":
        return product.category_fr;
      case "zh":
        return product.category_zh;
      case "en":
      default:
        return product.category_en;
    }
  };

  const getLocalizedText = (
    options: { en?: string | null; fr?: string | null; zh?: string | null },
    fallback?: string | null
  ): string | null => {
    switch (locale) {
      case "fr":
        return options.fr || options.en || fallback || null;
      case "zh":
        return options.zh || options.en || fallback || null;
      case "en":
      default:
        return options.en || fallback || null;
    }
  };

  const getProductBrand = (product: ProductClient): string | null =>
    getLocalizedText(
      { en: product.brand_en, fr: product.brand_fr, zh: product.brand_zh },
      null
    );

  const getProductPackageSize = (product: ProductClient): string | null =>
    getLocalizedText(
      {
        en: product.pkg_size_en,
        fr: product.pkg_size_fr,
        zh: product.pkg_size_zh,
      },
      null
    );

  const getProductMain = (product: ProductClient): string | null =>
    getLocalizedText(
      { en: product.main_en, fr: product.main_fr, zh: product.main_zh },
      product.item_description
    );

  const getProductDetail = (product: ProductClient): string | null =>
    getLocalizedText(
      { en: product.detail_en, fr: product.detail_fr, zh: product.detail_zh },
      null
    );

  const onAddToCart = async ({
    item_number,
    qty,
    unitSelection,
  }: AddToCartPayload) => {
    if (submitting) return;

    // Validate quantity
    if (qty < 1 || !Number.isFinite(qty)) {
      setMessage({
        type: "error",
        text: t("invalid_quantity") || "Please enter a valid quantity",
      });
      return;
    }

    setSubmitting(true);
    setMessage(null);
    const qtyToAdd = Math.max(1, Math.floor(qty));

    try {
      await mutate(
        CART_SUMMARY_KEY,
        async (current?: CartSummary) => {
          const res = await fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ item_number, qty: qtyToAdd, unitSelection }),
          });

          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data?.error || t("add_error"));
          }

          return {
            lineItemCount: Math.max(
              0,
              (current?.lineItemCount ?? 0) + qtyToAdd
            ),
          };
        },
        {
          populateCache: true,
          rollbackOnError: true,
          revalidate: true,
        }
      );

      setMessage({ type: "success", text: t("add_success") });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : t("add_error"),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = useMemo(
    () =>
      new Intl.NumberFormat("en-CA", {
        style: "currency",
        currency: "CAD",
      }),
    []
  );

  const basePriceCents = product ? toCents(product.selling_price) : null;
  const altPriceCents = product
    ? getAltPriceCents(product, basePriceCents)
    : null;
  const hasAltOption = Boolean(
    product?.alt_selling_unit && altPriceCents != null
  );
  const effectiveSelection: UnitSelection = hasAltOption
    ? unitSelection
    : "selling";
  const displayPriceCents =
    effectiveSelection === "alt" && altPriceCents != null
      ? altPriceCents
      : (basePriceCents ?? 0);
  const displayPrice = formatCurrency.format(displayPriceCents / 100);
  
  // Promo price logic - only applies to base unit, not alt unit
  const promoPriceCents = product?.promo_price ? toCents(product.promo_price) : null;
  const hasPromo = product?.has_promo && effectiveSelection === "selling" && promoPriceCents != null;
  const finalDisplayPrice = hasPromo && promoPriceCents
    ? formatCurrency.format(promoPriceCents / 100)
    : displayPrice;
  const originalPrice = hasPromo ? displayPrice : null;
  
  const unitLabel =
    effectiveSelection === "alt"
      ? product?.alt_selling_unit
      : product?.selling_unit || t("selling_unit");
  const selectLabelId = `unit-select-${slug}`;

  if (shouldRedirectToPage) {
    return null;
  }

  if (!product) return null;

  const galleryThumbs = (product.images || [])
    .map((img) => img.publicUrl)
    .filter((url): url is string => !!url);
  const category = getProductCategory(product);
  const brand = getProductBrand(product);
  const packageSize = getProductPackageSize(product);
  const primaryDescription = getProductDescription(product);
  const mainCopy = getProductMain(product);
  const detailCopy = getProductDetail(product);
  const inventoryStatus =
    product.inventory_qty === null
      ? t("stock_unknown")
      : product.inventory_qty > 0
        ? t("in_stock")
        : t("out_of_stock");

  const card = (
    <Card
      variant="outlined"
      sx={{
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        gap: { xs: 1.5, sm: 2.5 },
        p: { xs: 1.5, sm: 2 },
        alignItems: { xs: "stretch", sm: "center" },
        width: "100%",
        position: "relative",
        overflow: "visible",
        borderRadius: isModal ? 0 : 3,
        border: isModal ? "none" : "1px solid",
        borderColor: isModal ? "transparent" : "divider",
        bgcolor: isModal ? "transparent" : "background.paper",
        boxShadow: isModal ? "none" : "0 12px 40px rgba(15,23,42,0.08)",
      }}
    >
      {isModal && (
        <Box
          sx={{
            position: "absolute",
            top: 8,
            right: 8,
            display: "flex",
            gap: 1,
            alignItems: "center",
            zIndex: 2,
          }}
        >
          <IconButton
            aria-label={t("close")}
            onClick={() => router.back()}
            sx={{
              color: "grey.600",
            }}
          >
            <CloseIcon />
          </IconButton>
        </Box>
      )}
      {/* left: image */}
      <Box
        sx={{
          position: "relative",
          width: { xs: "100%", sm: 300 },
          height: { xs: 220, sm: 300 },
          flexShrink: { xs: 1, sm: 0 },
          bgcolor: "grey.100",
          borderRadius: 1,
        }}
      >
        <Image
          src={src}
          alt={product ? getProductDescription(product) : slug}
          fill
          sizes="180px"
          style={{ objectFit: "contain" }}
          onError={() => setSrc("/no_image_found.png")}
        />
      </Box>

      {/* right: stacked + right-aligned */}
      <CardContent
        sx={{
          p: 0,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: { xs: "stretch", sm: "flex-start" },
          justifyContent: "center",
          gap: 1.25,
          textAlign: "left",
        }}
      >
        <Typography
          variant="subtitle1"
          sx={{
            textTransform: "capitalize",
            fontWeight: 700,
            fontSize: { xs: 16, sm: 18 },
            letterSpacing: "-0.01em",
          }}
        >
          {getProductDescription(product)}
        </Typography>

        {getProductCategory(product) && (
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            {getProductCategory(product)}
          </Typography>
        )}

        {isAuth ? (
          <Box>
            {hasPromo && (
            <Chip
              label={t("sale_badge")}
              size="small"
              sx={{
                height: 20,
                bgcolor: "error.main",
                color: "white",
                fontWeight: 700,
                fontSize: 10,
                mb: 0.5,
                "& .MuiChip-label": { px: 1 },
              }}
            />
            )}
            <Typography
              variant="body1"
              sx={{
                fontWeight: 700,
                fontSize: { xs: 20, sm: 22 },
                letterSpacing: "-0.02em",
                color: hasPromo ? "error.main" : "text.primary",
              }}
            >
              {finalDisplayPrice}
            </Typography>
            {originalPrice && (
              <Typography
                variant="body2"
                sx={{
                  textDecoration: "line-through",
                  color: "text.secondary",
                  fontSize: { xs: 13, sm: 14 },
                }}
              >
                {t("was_price")} {originalPrice}
              </Typography>
            )}
          </Box>
        ) : (
          <>
            {/*
            <Chip
              size="small"
            label={t("login_to_view_price")}
            variant="outlined"
            />
            */}
          </>
        )}

        {isAuth && (
          <Box
            sx={{
              width: "100%",
              display: "flex",
              justifyContent: "flex-start",
              pt: 0.5,
            }}
          >
            {hasAltOption ? (
              <FormControl size="small" sx={{ minWidth: 160 }}>
                <InputLabel id={selectLabelId}>{t("selling_unit")}</InputLabel>
                <Select
                  labelId={selectLabelId}
                  label={t("selling_unit")}
                  value={unitSelection}
                  onChange={(event: SelectChangeEvent<UnitSelection>) =>
                    setUnitSelection(event.target.value as UnitSelection)
                  }
                >
                  <MenuItem value="selling">
                    {product?.selling_unit || t("selling_unit")}
                  </MenuItem>
                  <MenuItem value="alt">{product?.alt_selling_unit}</MenuItem>
                </Select>
              </FormControl>
            ) : (
              <Typography variant="body2" color="text.secondary">
                {unitLabel}
              </Typography>
            )}
          </Box>
        )}

        {isAuth ? (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 1,
              alignItems: "flex-end",
              width: "100%",
            }}
          >
            {message && (
              <Alert severity={message.type} sx={{ width: "100%" }}>
                {message.text}
              </Alert>
            )}
            <Box
              sx={{
                display: "flex",
                gap: 1,
                flexWrap: { xs: "wrap", sm: "nowrap" },
                justifyContent: { xs: "flex-start", sm: "flex-end" },
                width: "100%",
                alignItems: "center",
              }}
            >
              <TextField
                type="number"
                size="small"
                inputProps={{
                  min: 1,
                  style: { width: 70, textAlign: "center" },
                }}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                onBlur={(e) => {
                  const val = e.target.value.trim();
                  const numQty = Number(val);

                  if (val === "" || !Number.isFinite(numQty) || numQty < 1) {
                    setQty("1");
                  } else {
                    setQty(String(Math.max(1, Math.floor(numQty))));
                  }
                }}
                sx={{ width: { xs: 90, sm: "auto" } }}
              />
              <Button
                variant="contained"
                size="small"
                onClick={() =>
                  onAddToCart?.({
                    item_number: product.item_number,
                    qty: Number(qty) || 1,
                    unitSelection: hasAltOption ? unitSelection : "selling",
                  })
                }
                disabled={submitting}
                sx={{ minWidth: { xs: 86, sm: 110 } }}
              >
                {submitting ? t("adding") : t("add")}
              </Button>
              {isModal && (
                <IconButton
                  color="primary"
                  onClick={handleSaveToggle}
                  disabled={isSaving}
                  sx={{
                    border: isSaved ? "1px solid" : "1px solid transparent",
                    borderColor: isSaved ? "primary.main" : "transparent",
                    ml: { xs: "auto", sm: 0 },
                  }}
                  aria-label={isSaved ? t("saved") : t("save")}
                >
                  <SaveIcon fontSize="small" />
                </IconButton>
              )}
            </Box>
          </Box>
        ) : (
          <Button
            variant="contained"
            onClick={handleLoginCtaClick}
            aria-label={loginToAddToCartLabel}
            sx={{ minHeight: 40, textTransform: "none", px: 2, alignSelf: "flex-start" }}
          >
            {loginToAddToCartLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );

  if (showModal) {
    return (
      <Dialog
        open
        onClose={() => router.back()}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            borderRadius: 3,
            overflow: "hidden",
          },
        }}
      >
        {card}
      </Dialog>
    );
  }

  return (
    <Container maxWidth={false} sx={{ py: { xs: 4, md: 6 }, width: "100%" }}>
      {showBackButton && (
        <Button
          startIcon={<ArrowBackIosNewIcon fontSize="small" />}
          sx={{ mb: 2, textTransform: "none" }}
          onClick={() => router.back()}
        >
          {backLabel}
        </Button>
      )}
      <Box sx={{ width: "100%" }}>
        <Paper
          elevation={1}
          sx={{
            p: { xs: 3, md: 4 },
            mb: { xs: 3, md: 4 },
            background: (theme) =>
              `linear-gradient(135deg, ${theme.palette.primary.light}12, ${theme.palette.secondary.light}10)`,
            border: (theme) => `1px solid ${theme.palette.primary.light}30`,
          }}
        >
          <Stack spacing={1.5}>
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
              {category && <Chip size="small" label={category} />}
              {brand && <Chip size="small" label={brand} variant="outlined" />}
            </Stack>
            <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
              {primaryDescription}
            </Typography>
            <Typography
              variant="body1"
              sx={{ color: "text.secondary", maxWidth: 720 }}
            >
              {detailCopy || mainCopy}
            </Typography>
            <Stack
              direction="row"
              spacing={2}
              sx={{ flexWrap: "wrap", color: "text.secondary" }}
            >
              <Typography variant="caption">#{product.item_number}</Typography>
              <Typography variant="caption">{inventoryStatus}</Typography>
            </Stack>
          </Stack>
        </Paper>

        {/* main content section full view*/}
        <Box
          sx={{
            display: "grid",
            gap: { xs: 3, md: 4 },
            gridTemplateColumns: {
              xs: "1fr",
              md: "minmax(0, 7fr) minmax(0, 5fr)",
            },
            width: "100%",
          }}
        >
          {/* image section full view*/}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, md: 3 },
              borderRadius: 3,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: "background.paper",
              height: { md: 420 },
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Box
              sx={{
                position: "relative",
                width: { xs: "100%", md: 560 },
                mx: "auto",
                height: { xs: 220, md: 300 },
                bgcolor: "grey.50",
                borderRadius: 2,
                overflow: "hidden",
                alignSelf: "center",
              }}
            >
              <Image
                src={src}
                alt={primaryDescription}
                fill
                sizes="(max-width: 900px) 85vw, 560px"
                style={{ objectFit: "contain" }}
                onError={() => setSrc("/no_image_found.png")}
              />
            </Box>
            {galleryThumbs.length > 1 && (
              <Stack
                direction="row"
                spacing={1}
                sx={{ mt: 2, flexWrap: "wrap" }}
              >
                {galleryThumbs.map((img) => (
                  <Box
                    key={img}
                    onClick={() => setSrc(img)}
                    sx={{
                      width: 72,
                      height: 72,
                      borderRadius: 1.5,
                      border: "1px solid",
                      borderColor: img === src ? "primary.main" : "divider",
                      bgcolor: "background.default",
                      position: "relative",
                      cursor: "pointer",
                      overflow: "hidden",
                    }}
                  >
                    <Image
                      src={img}
                      alt={primaryDescription}
                      fill
                      style={{ objectFit: "contain" }}
                    />
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>

          {/* price section full view*/}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, md: 3 },
              borderRadius: 3,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: "background.paper",
              height: { md: 420 },
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Stack spacing={3} sx={{ flex: 1 }}>
              <Stack spacing={0.5}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {t("price")}
                </Typography>
                {isAuth ? (
                <Box>
                  {hasPromo && (
                    <Chip
                      label={t("sale_price_badge")}
                      size="small"
                      sx={{
                        height: 22,
                        bgcolor: "error.main",
                        color: "white",
                        fontWeight: 700,
                        fontSize: 11,
                        mb: 1,
                        "& .MuiChip-label": { px: 1 },
                      }}
                    />
                  )}
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 700,
                      fontSize: { xs: 26, md: 28 },
                      letterSpacing: "-0.01em",
                      color: hasPromo ? "error.main" : "text.primary",
                    }}
                  >
                    {finalDisplayPrice}
                  </Typography>
                  {originalPrice && (
                    <Typography
                      variant="body1"
                      sx={{
                        textDecoration: "line-through",
                        color: "text.secondary",
                        fontSize: 16,
                        mt: 0.5,
                      }}
                    >
                      {t("was_price")} {originalPrice}
                    </Typography>
                  )}
                </Box>
                ) : (
                  <Chip size="small" label={t("login_to_view_price")} variant="outlined" />
                )}
                {isAuth && (
                  <Box
                    sx={{
                      width: "100%",
                      display: "flex",
                      justifyContent: "flex-start",
                      pt: 0.5,
                    }}
                  >
                    {hasAltOption ? (
                      <FormControl size="small" sx={{ minWidth: 160 }}>
                        <InputLabel id={selectLabelId}>
                          {t("selling_unit")}
                        </InputLabel>
                        <Select
                          labelId={selectLabelId}
                          label={t("selling_unit")}
                          value={unitSelection}
                          onChange={(event: SelectChangeEvent<UnitSelection>) =>
                            setUnitSelection(
                              event.target.value as UnitSelection
                            )
                          }
                        >
                          <MenuItem value="selling">
                            {product?.selling_unit || t("selling_unit")}
                          </MenuItem>
                          <MenuItem value="alt">
                            {product?.alt_selling_unit}
                          </MenuItem>
                        </Select>
                      </FormControl>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        {unitLabel}
                      </Typography>
                    )}
                  </Box>
                )}
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  {inventoryStatus}
                </Typography>
              </Stack>

              <Stack spacing={1.5} sx={{ width: "100%" }}>
                {isAuth && message && (
                  <Alert severity={message.type}>{message.text}</Alert>
                )}
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  sx={{ width: "100%" }}
                >
                  {isAuth ? (
                    <>
                      <TextField
                        type="number"
                        size="small"
                        inputProps={{ min: 1 }}
                        value={qty}
                        onChange={(e) => setQty(e.target.value)}
                        onBlur={(e) => {
                          const val = e.target.value.trim();
                          const numQty = Number(val);

                          if (
                            val === "" ||
                            !Number.isFinite(numQty) ||
                            numQty < 1
                          ) {
                            setQty("1");
                          } else {
                            setQty(String(Math.max(1, Math.floor(numQty))));
                          }
                        }}
                        sx={{ width: 100 }}
                      />
                      <Button
                        variant="contained"
                        onClick={() =>
                          onAddToCart?.({
                            item_number: product.item_number,
                            qty: Number(qty) || 1,
                            unitSelection: hasAltOption
                              ? unitSelection
                              : "selling",
                          })
                        }
                        disabled={submitting}
                        sx={{ minWidth: { xs: 90, md: 100 }, minHeight: 40 }}
                      >
                        {submitting ? t("adding") : t("add")}
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="contained"
                      onClick={handleLoginCtaClick}
                      aria-label={loginToAddToCartLabel}
                      sx={{ minHeight: 40, textTransform: "none", px: 2 }}
                    >
                      {loginToAddToCartLabel}
                    </Button>
                  )}
                  {isAuth ? (
                    <Box sx={{ ml: "auto" }}>
                      <Button
                        color="primary"
                        variant="text"
                        startIcon={<SaveIcon fontSize="small" />}
                        onClick={handleSaveToggle}
                        disabled={isSaving}
                        aria-label={saveLabel}
                        sx={{
                          minWidth: { xs: 40, md: 120 },
                          px: { xs: 1, md: 2 },
                        }}
                      >
                        <Box
                          component="span"
                          sx={{
                            "@media (max-width: 379px)": {
                              display: "none",
                            },
                          }}
                        >
                          {saveLabel}
                        </Box>
                      </Button>
                    </Box>
                  ) : null}
                </Stack>
              </Stack>

              <Divider />

              <Stack spacing={1}>
                <Typography
                  variant="subtitle2"
                  sx={{ color: "text.secondary", letterSpacing: "0.08em" }}
                >
                  {t("details")}
                </Typography>
                <Stack spacing={1}>
                  {packageSize && (
                    <Typography variant="body2">
                      {t("package_size")}: {packageSize}
                    </Typography>
                  )}
                  {product.selling_unit && (
                    <Typography variant="body2">
                      {t("selling_unit")}: {product.selling_unit}
                    </Typography>
                  )}
                  {product.alt_selling_unit && product.alt_selling_price && (
                    <Typography variant="body2">
                      {t("alt_unit")}: {product.alt_selling_unit} ($
                      {product.alt_selling_price})
                    </Typography>
                  )}
                </Stack>
              </Stack>
            </Stack>
          </Paper>
        </Box>
      </Box>
    </Container>
  );
}
