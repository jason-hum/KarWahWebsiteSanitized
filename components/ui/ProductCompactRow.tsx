"use client";

import Image from "next/image";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import Chip from "@mui/material/Chip";
import ArrowForwardIosRounded from "@mui/icons-material/ArrowForwardIosRounded";
import LocalOffer from "@mui/icons-material/LocalOffer";
import type { ProductClient } from "@/types/client-product";
import type { ProductReferrer } from "@/types/product-referrer";
import { useEffect, useMemo, useState, MouseEvent } from "react";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toTitleCaseIfAllCaps } from "@/lib/formatting/titleCase";
import { alpha } from "@mui/material/styles";
import { useRouter } from "next/navigation";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { constructProductSlug } from "@/lib/formatting/sanitizeUrl";

interface ProductCompactRowProps {
  product: ProductClient;
  isLast?: boolean;
  priority?: boolean;
  referrer?: ProductReferrer | null;
}

export default function ProductCompactRow({
  product,
  isLast = false,
  priority = false,
  referrer = null,
}: ProductCompactRowProps) {
  const locale = useLocale();
  const t = useTranslations("promotions");
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"), { noSsr: true });
  const [src, setSrc] = useState(product.thumb_url || "/thumbs/no_image_found.webp");
  const [hasImage, setHasImage] = useState(true);
  const productSlug = useMemo(
    () => constructProductSlug(product.item_number, product.item_description),
    [product.item_description, product.item_number]
  );
  const baseProductHref = `/products/${productSlug}`;
  const productHref = referrer ? `${baseProductHref}?ref=${referrer}` : baseProductHref;

  useEffect(() => {
    setSrc(product.thumb_url || "/thumbs/no_image_found.webp");
    setHasImage(true);
  }, [product.thumb_url, product.item_number]);

  const description = useMemo(() => {
    const raw =
      locale === "fr"
        ? product.desc_fr || product.item_description
        : locale === "zh"
          ? product.desc_zh || product.item_description
          : product.desc_en || product.item_description;
    return toTitleCaseIfAllCaps(raw);
  }, [locale, product.desc_fr, product.desc_zh, product.desc_en, product.item_description]);

  const packageSize = useMemo(() => {
    return locale === "fr"
      ? product.pkg_size_fr
      : locale === "zh"
        ? product.pkg_size_zh
        : product.pkg_size_en;
  }, [locale, product.pkg_size_fr, product.pkg_size_zh, product.pkg_size_en]);

  const brand = useMemo(() => {
    const raw =
      locale === "fr"
        ? product.brand_fr || product.brand_en
        : locale === "zh"
          ? product.brand_zh || product.brand_en
          : product.brand_en;
    return raw || null;
  }, [locale, product.brand_en, product.brand_fr, product.brand_zh]);

  const displayPrice = useMemo(() => {
    const n = Number(product.selling_price);
    if (!Number.isFinite(n)) return `$${product.selling_price}`;
    return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(n);
  }, [product.selling_price]);

  const promoPrice = useMemo(() => {
    if (!product.promo_price) return null;
    const n = Number(product.promo_price);
    if (!Number.isFinite(n)) return null;
    return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(n);
  }, [product.promo_price]);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (isMobile) {
      event.preventDefault();
      // Force full-page navigation to avoid the modal intercept on mobile.
      window.location.assign(productHref);
      return;
    }
    router.prefetch(productHref);
  };

  return (
    <Link
      href={productHref}
      style={{ textDecoration: "none", color: "inherit" }}
      prefetch={false}
      onClick={handleClick}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: { xs: 1.5, sm: 1.75 },
          px: { xs: 1.5, sm: 2 },
          py: 1.5,

          position: "relative",
          borderBottom: isLast ? "none" : "1px solid",
          borderColor: "divider",
          bgcolor: "transparent",

          cursor: "pointer",
          transition: "transform 140ms ease, background-color 140ms ease",
          "&:hover": {
            transform: "translateY(-1px)",
            backgroundColor: (theme) => alpha(theme.palette.primary.light, 0.08),
          },
          "&:focus-within": {
            outline: "3px solid rgba(17,21,60,0.22)",
            outlineOffset: 2,
          },
        }}
      >
        {/* thumbnail: rounded + inner ring */}
        <Box
          sx={{
            width: 56,
            height: 56,
            flex: "0 0 56px",
            borderRadius: 2,
            position: "relative",
            overflow: "hidden",
            bgcolor: (theme) => alpha(theme.palette.primary.light, 0.06),
            border: "1px solid",
            borderColor: (theme) => alpha(theme.palette.primary.main, 0.12),
          }}
        >
          <Image
            src={hasImage ? src : "/thumbs/no_image_found.webp"}
            alt={description}
            fill
            sizes="56px"
            style={{ objectFit: "contain", padding: 7 }}
            priority={priority}
            loading={priority ? undefined : "lazy"}
            onError={() => {
              setHasImage(false);
              setSrc("/thumbs/no_image_found.webp");
            }}
          />
        </Box>

        {/* middle: hierarchy */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: 14.5,
              fontWeight: 700,
              letterSpacing: "-0.01em",
              lineHeight: 1.25,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {description}
          </Typography>

          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{ mt: 0.45, minWidth: 0, color: "text.secondary", flexWrap: "wrap", rowGap: 0.5 }}
          >
            <Typography variant="caption" sx={{ fontSize: 12, fontVariantNumeric: "tabular-nums" }}>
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
                    flex: "0 0 auto",
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: 12,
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
                    flex: "0 0 auto",
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: 12,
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
        </Box>

        {/* right: price + promo badge + chevron */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {product.has_promo && (
            <Chip
              label={t("sale_compact_badge")}
              icon={<LocalOffer sx={{ fontSize: 12 }} />}
              size="small"
              sx={{
                height: 20,
                bgcolor: "error.main",
                color: "white",
                fontWeight: 600,
                fontSize: 10,
                "& .MuiChip-icon": {
                  color: "white",
                  fontSize: 12,
                },
                "& .MuiChip-label": {
                  px: 0.75,
                },
              }}
            />
          )}
          
          {promoPrice ? (
            <Box sx={{ minWidth: 88, textAlign: "right" }}>
              <Typography
                sx={{
                  fontSize: 15,
                  fontWeight: 700,
                  letterSpacing: "-0.01em",
                  fontVariantNumeric: "tabular-nums",
                  color: "error.main",
                  lineHeight: 1.2,
                }}
              >
                {promoPrice}
              </Typography>
              <Typography
                sx={{
                  fontSize: 10,
                  fontWeight: 500,
                  letterSpacing: "-0.01em",
                  fontVariantNumeric: "tabular-nums",
                  textDecoration: "line-through",
                  color: "text.secondary",
                  lineHeight: 1,
                }}
              >
                {displayPrice}
              </Typography>
            </Box>
          ) : (
            <Typography
              sx={{
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: "-0.01em",
                fontVariantNumeric: "tabular-nums",
                minWidth: 88,
                textAlign: "right",
                color: "text.primary",
              }}
            >
              {displayPrice}
            </Typography>
          )}

          <Box
            sx={{
              width: 28,
              height: 28,
              borderRadius: 999,
              display: "grid",
              placeItems: "center",
              border: "1px solid",
              borderColor: (theme) => alpha(theme.palette.primary.main, 0.12),
              bgcolor: (theme) => alpha(theme.palette.background.paper, 0.85),
            }}
          >
            <ArrowForwardIosRounded
              sx={{
                fontSize: 14,
                color: "rgba(17,24,39,0.50)",
              }}
            />
          </Box>
        </Box>
      </Box>
    </Link>
  );
}
