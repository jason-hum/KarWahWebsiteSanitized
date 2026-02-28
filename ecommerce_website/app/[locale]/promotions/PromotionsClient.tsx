"use client";

import React from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useTranslations, useLocale } from "next-intl";
import {
  Container,
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Chip,
  Paper,
  Alert,
  Stack,
  Divider,
  Grid,
} from "@mui/material";
import {
  LocalOffer,
  CalendarMonth,
  ShoppingCart,
  Percent,
  AttachMoney,
  InfoOutlined,
  Inventory,
} from "@mui/icons-material";
import { constructProductSlug } from "@/lib/formatting/sanitizeUrl";

type PromoProductImage = {
  id: string;
  publicUrl: string;
  alt: string | null;
  sortOrder: number;
  width: number | null;
  height: number | null;
};

type PromoProduct = {
  item_number: string;
  item_description: string;
  desc_en?: string;
  desc_fr?: string;
  desc_zh?: string;
  selling_price: string;
  thumb_url: string;
  photo_file?: string;
  brand_en?: string;
  brand_fr?: string;
  brand_zh?: string;
  pkg_size_en?: string;
  pkg_size_fr?: string;
  pkg_size_zh?: string;
  images?: PromoProductImage[];
  fixedPriceCents?: number | null;
};

type Promotion = {
  id: string;
  code: string;
  type: string;
  value: number;
  notes?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  minSubtotalCents?: number | null;
  maxDiscountCents?: number | null;
  firstOrderOnly?: boolean;
  hasProductRestrictions: boolean;
  products: PromoProduct[];
  redemptionCount: number;
  maxRedemptions?: number | null;
};

type PromotionsClientProps = {
  promotions: Promotion[];
  isAuthenticated: boolean;
  userRole: string;
};

export default function PromotionsClient({
  promotions,
  isAuthenticated,
  userRole,
}: PromotionsClientProps) {
  const t = useTranslations("promotions");
  const locale = useLocale();

  const getProductName = (product: PromoProduct): string => {
    if (locale === "fr") return product.desc_fr || product.item_description;
    if (locale === "zh") return product.desc_zh || product.item_description;
    return product.desc_en || product.item_description;
  };

  const getProductImageUrl = (product: PromoProduct): string => {
    // Priority 1: Use product images if available
    if (product.images && product.images.length > 0) {
      const primaryImage = product.images.find((img) => img.sortOrder === 0);
      if (primaryImage?.publicUrl) return primaryImage.publicUrl;
      if (product.images[0]?.publicUrl) return product.images[0].publicUrl;
    }

    // Priority 2: Use legacy photo_file
    if (product.photo_file) {
      return `/product_photos/${product.photo_file}`;
    }

    // Priority 3: Fallback to thumb_url
    return product.thumb_url || "/thumbs/no_image_found.webp";
  };

  const formatDiscount = (promo: Promotion): string => {
    if (promo.type === "PERCENT_OFF") {
      return `${promo.value}% ${t("off")}`;
    }
    if (promo.type === "FIXED_PRICE") {
      const prices = promo.products
        .map((product) => product.fixedPriceCents)
        .filter((price): price is number => typeof price === "number");
      if (!prices.length) {
        return t("fixed_price");
      }
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      if (minPrice === maxPrice) {
        return `${t("fixed_price")} $${(minPrice / 100).toFixed(2)}`;
      }
      return `${t("fixed_price")} $${(minPrice / 100).toFixed(2)}-$${(maxPrice / 100).toFixed(2)}`;
    }
    return `$${(promo.value / 100).toFixed(2)} ${t("off")}`;
  };

  const formatDate = (dateStr: string | null | undefined): string => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString(locale, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatMoney = (cents: number | null | undefined): string => {
    if (!cents) return "";
    return `$${(cents / 100).toFixed(2)}`;
  };

  // Helper function to determine optimal grid columns based on product count
  const getProductGridSize = (productCount: number) => {
    // 1 product: Takes 1/3 of desktop width (centered with flex)
    if (productCount === 1) {
      return { xs: 12, sm: 8, md: 4 };
    }

    // 2 products: Each takes 1/2 width
    if (productCount === 2) {
      return { xs: 12, sm: 6, md: 6 };
    }

    // 3 products: Each takes 1/3 width (full row)
    if (productCount === 3) {
      return { xs: 12, sm: 6, md: 4 };
    }

    // 4-8 products: 2 per row on mobile, 2 on tablet, 4 on desktop
    if (productCount >= 4 && productCount <= 8) {
      return { xs: 6, sm: 6, md: 3 };
    }

    // 9-12 products: 2 per row on mobile, 3 on tablet, 4 on desktop
    if (productCount >= 9 && productCount <= 12) {
      return { xs: 6, sm: 4, md: 3 };
    }

    // 13-16 products: 2 per row on mobile, 3 on tablet, 6 on desktop
    if (productCount >= 13 && productCount <= 16) {
      return { xs: 6, sm: 4, md: 2 };
    }

    // Default fallback for >16 products
    return { xs: 6, sm: 4, md: 2 };
  };

  const promoCardImageHeights = { xs: 220, sm: 260, md: 280 };

  if (promotions.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <LocalOffer sx={{ fontSize: 64, color: "text.secondary", mb: 2 }} />
          <Typography variant="h5" gutterBottom>
            {t("no_active")}
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            {t("no_active_desc")}
          </Typography>
          <Button
            component={Link}
            href="/catalog"
            variant="contained"
            color="primary"
          >
            {t("browse_products")}
          </Button>
        </Paper>
      </Container>
    );
  }

  // Separate promotions by type
  const orderWidePromos = promotions.filter(
    (p) => !p.hasProductRestrictions
  );
  const productSpecificPromos = promotions.filter(
    (p) => p.hasProductRestrictions
  );

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Hero Section */}
      <Box sx={{ mb: 4, textAlign: "center" }}>
        <Typography
          variant="h3"
          component="h1"
          sx={{
            fontWeight: 800,
            mb: 1,
            background: (theme) =>
              `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          {t("hero.title")}
        </Typography>
        <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
          {t("hero.subtitle")}
        </Typography>
        <Chip
          icon={<LocalOffer />}
          label={t("hero.badge", { count: promotions.length })}
          color="primary"
          sx={{ fontWeight: 600 }}
        />
      </Box>

      {/* Order-wide Promotions */}
      {orderWidePromos.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="h5"
            fontWeight={700}
            sx={{ mb: 2, display: "flex", alignItems: "center", gap: 1 }}
          >
            <ShoppingCart />
            {t("order_wide.title")}
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            {t("order_wide.subtitle")}
          </Typography>
          <Grid container spacing={3}>
            {orderWidePromos.map((promo) => (
              <Grid size={{ xs: 12, md: 6 }} key={promo.id}>
                <Card
                  elevation={3}
                  sx={{
                    height: "100%",
                    transition: "transform 0.2s, box-shadow 0.2s",
                    "&:hover": {
                      transform: "translateY(-4px)",
                      boxShadow: (theme) => theme.shadows[12],
                    },
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "start",
                        mb: 2,
                      }}
                    >
                      <Box>
                        <Typography
                          variant="overline"
                          color="text.secondary"
                          sx={{ fontWeight: 600 }}
                        >
                          {t("promo_code")}
                        </Typography>
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                            mb: 1,
                          }}
                        >
                          <Typography
                            variant="h4"
                            fontWeight={800}
                            sx={{
                              fontFamily: "monospace",
                              color: "primary.main",
                              letterSpacing: 1,
                            }}
                          >
                            {promo.code}
                          </Typography>
                        </Box>
                      </Box>
                      <Chip
                        icon={
                          promo.type === "PERCENT_OFF" ? (
                            <Percent />
                          ) : (
                            <AttachMoney />
                          )
                        }
                        label={formatDiscount(promo)}
                        color="success"
                        sx={{ fontSize: "1rem", fontWeight: 700, px: 1 }}
                      />
                    </Box>

                    {promo.notes && (
                      <Alert
                        severity="info"
                        icon={<InfoOutlined />}
                        sx={{ mb: 2 }}
                      >
                        {promo.notes}
                      </Alert>
                    )}

                    <Divider sx={{ my: 2 }} />

                    <Stack spacing={1.5}>
                      {promo.endsAt && (
                        <Box
                          sx={{ display: "flex", alignItems: "center", gap: 1 }}
                        >
                          <CalendarMonth fontSize="small" color="action" />
                          <Typography variant="body2">
                            <strong>{t("expires")}:</strong>{" "}
                            {formatDate(promo.endsAt)}
                          </Typography>
                        </Box>
                      )}

                      {promo.minSubtotalCents && (
                        <Typography variant="body2" color="text.secondary">
                          • {t("min_order")}:{" "}
                          {formatMoney(promo.minSubtotalCents)}
                        </Typography>
                      )}

                      {promo.maxDiscountCents && (
                        <Typography variant="body2" color="text.secondary">
                          • {t("max_discount")}:{" "}
                          {formatMoney(promo.maxDiscountCents)}
                        </Typography>
                      )}

                      {promo.firstOrderOnly && (
                        <Typography variant="body2" color="text.secondary">
                          • {t("first_order_only")}
                        </Typography>
                      )}

                      {promo.maxRedemptions && (
                        <Typography variant="body2" color="text.secondary">
                          •{" "}
                          {t("redemptions_remaining", {
                            remaining:
                              promo.maxRedemptions - promo.redemptionCount,
                            total: promo.maxRedemptions,
                          })}
                        </Typography>
                      )}
                    </Stack>

                    <Button
                      component={Link}
                      href="/catalog"
                      variant="contained"
                      fullWidth
                      sx={{ mt: 3 }}
                      startIcon={<ShoppingCart />}
                    >
                      {t("shop_now")}
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* Product-Specific Promotions */}
      {productSpecificPromos.length > 0 && (
        <Box>
          <Typography
            variant="h5"
            fontWeight={700}
            sx={{ mb: 2, display: "flex", alignItems: "center", gap: 1 }}
          >
            <Inventory />
            {t("product_specific.title")}
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            {t("product_specific.subtitle")}
          </Typography>
          <Stack spacing={3}>
            {productSpecificPromos.map((promo) => (
              <Card
                key={promo.id}
                elevation={3}
                sx={{
                  transition: "transform 0.2s, box-shadow 0.2s",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: (theme) => theme.shadows[12],
                  },
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  {/* Promo Header */}
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "start",
                      mb: 2,
                      flexWrap: "wrap",
                      gap: 2,
                    }}
                  >
                    <Box>
                      <Typography
                        variant="overline"
                        color="text.secondary"
                        sx={{ fontWeight: 600 }}
                      >
                        {t("promo_code")}
                      </Typography>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 2,
                          mb: 1,
                        }}
                      >
                        <Typography
                          variant="h5"
                          fontWeight={800}
                          sx={{
                            fontFamily: "monospace",
                            color: "primary.main",
                            letterSpacing: 1,
                          }}
                        >
                          {promo.code}
                        </Typography>
                        <Chip
                          icon={
                            promo.type === "PERCENT_OFF" ? (
                              <Percent />
                            ) : (
                              <AttachMoney />
                            )
                          }
                          label={formatDiscount(promo)}
                          color="success"
                          sx={{ fontWeight: 700 }}
                        />
                      </Box>
                    </Box>
                  </Box>

                  {promo.notes && (
                    <Alert
                      severity="info"
                      icon={<InfoOutlined />}
                      sx={{ mb: 2 }}
                    >
                      {promo.notes}
                    </Alert>
                  )}

                  {/* Restrictions */}
                  {(promo.endsAt ||
                    promo.minSubtotalCents ||
                    promo.maxDiscountCents ||
                    promo.firstOrderOnly) && (
                    <Box sx={{ mb: 2 }}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: "block", mb: 1 }}
                      >
                        {t("restrictions")}:
                      </Typography>
                      <Stack
                        direction="row"
                        spacing={1}
                        flexWrap="wrap"
                        useFlexGap
                      >
                        {promo.endsAt && (
                          <Chip
                            size="small"
                            icon={<CalendarMonth fontSize="small" />}
                            label={`${t("expires")}: ${formatDate(promo.endsAt)}`}
                            variant="outlined"
                          />
                        )}
                        {promo.minSubtotalCents && (
                          <Chip
                            size="small"
                            label={`${t("min_order")}: ${formatMoney(promo.minSubtotalCents)}`}
                            variant="outlined"
                          />
                        )}
                        {promo.maxDiscountCents && (
                          <Chip
                            size="small"
                            label={`${t("max_discount")}: ${formatMoney(promo.maxDiscountCents)}`}
                            variant="outlined"
                          />
                        )}
                        {promo.firstOrderOnly && (
                          <Chip
                            size="small"
                            label={t("first_order_only")}
                            variant="outlined"
                          />
                        )}
                      </Stack>
                    </Box>
                  )}

                  <Divider sx={{ my: 2 }} />

                  {/* Products Grid */}
                  <Typography
                    variant="subtitle2"
                    fontWeight={600}
                    sx={{ mb: 2 }}
                  >
                    {t("eligible_products")}:
                  </Typography>
                  <Grid
                    container
                    spacing={2}
                    sx={
                      promo.products.length === 1
                        ? { justifyContent: "center" }
                        : undefined
                    }
                  >
                    {promo.products.map((product) => {
                      const productHref = `/products/${constructProductSlug(
                        product.item_number,
                        product.item_description
                      )}?ref=promotions`;

                      return (
                        <Grid
                          size={getProductGridSize(promo.products.length)}
                          key={product.item_number}
                        >
                          <Link
                            href={productHref}
                            style={{ textDecoration: "none" }}
                          >
                            <Paper
                              elevation={1}
                              sx={{
                                p: 2,
                                height: "100%",
                                transition: "all 0.2s",
                                cursor: "pointer",
                                "&:hover": {
                                  elevation: 4,
                                  transform: "translateY(-2px)",
                                },
                              }}
                            >
                              <Box
                                sx={{
                                  mb: 1,
                                  borderRadius: 1,
                                  position: "relative",
                                  width: "100%",
                                  height: promoCardImageHeights,
                                  flexShrink: { xs: 1, sm: 0 },
                                  bgcolor: "grey.100",
                                }}
                              >
                                <Image
                                  src={getProductImageUrl(product)}
                                  alt={getProductName(product)}
                                  fill
                                  sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 33vw"
                                  style={{ objectFit: "contain" }}
                                />
                              </Box>
                              <Typography
                                variant="body2"
                                fontWeight={600}
                                sx={{
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  display: "-webkit-box",
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: "vertical",
                                  minHeight: "2.5em",
                                }}
                              >
                                {getProductName(product)}
                              </Typography>
                              <Box sx={{ mt: 0.5 }}>
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                >
                                  {product.item_number}
                                </Typography>
                              </Box>
                              {/* Price display for fixed-price promos */}
                              {product.fixedPriceCents && (
                                <Box sx={{ mt: 1 }}>
                                  <Typography
                                    variant="body2"
                                    fontWeight={700}
                                    sx={{
                                      color: "error.main",
                                      fontSize: 14,
                                    }}
                                  >
                                    ${(product.fixedPriceCents / 100).toFixed(2)}
                                  </Typography>
                                  <Typography
                                    variant="caption"
                                    sx={{
                                      color: "text.secondary",
                                      textDecoration: "line-through",
                                      fontSize: 11,
                                    }}
                                  >
                                    {product.selling_price}
                                  </Typography>
                                </Box>
                              )}
                              {!product.fixedPriceCents && (
                                <Box sx={{ mt: 1 }}>
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                  >
                                    {product.selling_price}
                                  </Typography>
                                </Box>
                              )}
                            </Paper>
                          </Link>
                        </Grid>
                      );
                    })}
                  </Grid>
                </CardContent>
              </Card>
            ))}
          </Stack>
        </Box>
      )}

      {/* Footer Note */}
      <Paper
        elevation={0}
        sx={{
          mt: 4,
          p: 3,
          bgcolor: "grey.50",
          border: "1px solid",
          borderColor: "divider",
        }}
      >
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ textAlign: "center" }}
        >
          {t("footer_note")}
        </Typography>
      </Paper>
    </Container>
  );
}
