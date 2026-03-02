"use client";

// Categories: desktop carousel + mobile grid; props supply category data.

import React, { useRef } from "react";
import Image from "next/image";
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Grid,
  IconButton,
  Typography,
} from "@mui/material";
import { ChevronLeft, ChevronRight } from "@mui/icons-material";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  SectionContainer,
  SectionHeading,
  focusVisibleSx,
  outlinedCardSx,
  typographyScale,
} from "../ui";

export type CategoryTile = {
  category_en: string | null;
  category_fr: string | null;
  category_zh: string | null;
  category_num: string | null;
  image: string;
};

const getCategoryLabel = (locale: string, category: CategoryTile) => {
  if (locale === "fr") {
    return category.category_fr || category.category_en || "";
  }
  if (locale === "zh") {
    return category.category_zh || category.category_en || "";
  }
  return category.category_en || "";
};

const CategoryCard = ({
  category,
  locale,
}: {
  category: CategoryTile;
  locale: string;
}) => {
  const label = getCategoryLabel(locale, category);
  const href = category.category_en
    ? `/catalog?category=${encodeURIComponent(category.category_en)}`
    : "/catalog";

  return (
    <Card variant="outlined" sx={{ height: "100%", ...outlinedCardSx }}>
      <CardActionArea
        component={Link}
        href={href}
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "stretch",
          transition: "transform 0.2s ease, box-shadow 0.2s ease",
          "&:hover": {
            transform: "translateY(-3px)",
            boxShadow: 3,
          },
          ...focusVisibleSx,
        }}
      >
        <Box
          sx={{
            position: "relative",
            paddingTop: "100%",
            backgroundColor: "grey.100",
          }}
        >
          <Image
            src={category.image}
            alt={label}
            fill
            sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, 16vw"
            style={{ objectFit: "cover" }}
          />
        </Box>
        <CardContent sx={{ p: { xs: 1, md: 1.5 } }}>
          <Typography
            variant="body2"
            sx={{
              fontWeight: 600,
              textAlign: "center",
              fontSize: typographyScale.body,
            }}
          >
            {label}
          </Typography>
        </CardContent>
      </CardActionArea>
    </Card>
  );
};

export const MobileCategoriesGrid = ({
  categories,
}: {
  categories: CategoryTile[];
}) => {
  const t = useTranslations("home");
  const locale = useLocale();
  const visible = categories.slice(0, 8);
  const showSkeleton = visible.length === 0;

  return (
    <Box sx={{ display: { xs: "block", md: "none" } }}>
      <Typography component="h3" variant="h5" sx={{ mb: 2, fontWeight: 600 }}>
        {t("categories_title")}
      </Typography>
      <Grid container spacing={1.5}>
        {showSkeleton
          ? Array.from({ length: 8 }).map((_, idx) => (
              <Grid size={{ xs: 6 }} key={`cat-skel-${idx}`}>
                <Card variant="outlined">
                  <Box
                    sx={{ paddingTop: "100%", backgroundColor: "grey.200" }}
                  />
                  <CardContent sx={{ p: 1 }}>
                    <Box
                      sx={{
                        height: 16,
                        backgroundColor: "grey.200",
                        borderRadius: 1,
                      }}
                    />
                  </CardContent>
                </Card>
              </Grid>
            ))
          : visible.map((cat) => (
              <Grid
                size={{ xs: 6 }}
                key={cat.category_num ?? cat.category_en ?? getCategoryLabel(locale, cat)}
              >
                <Card variant="outlined">
                  <CardActionArea
                    component={Link}
                    href={
                      cat.category_en
                        ? `/catalog?category=${encodeURIComponent(cat.category_en)}`
                        : "/catalog"
                    }
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "stretch",
                    }}
                  >
                    <Box
                      sx={{
                        position: "relative",
                        paddingTop: "100%",
                        backgroundColor: "grey.100",
                      }}
                    >
                      <Image
                        src={cat.image}
                        alt={getCategoryLabel(locale, cat)}
                        fill
                        sizes="50vw"
                        style={{ objectFit: "cover" }}
                      />
                    </Box>
                    <CardContent sx={{ p: 1 }}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                          textAlign: "center",
                          fontSize: typographyScale.body,
                        }}
                      >
                        {getCategoryLabel(locale, cat)}
                      </Typography>
                    </CardContent>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
      </Grid>
      <CardActionArea
        component={Link}
        href="/catalog"
        sx={{ mt: 2, borderRadius: 1, border: "1px solid", borderColor: "grey.300" }}
      >
        <Box
          sx={{
            width: "100%",
            textAlign: "center",
            py: 1.5,
            fontWeight: 600,
            fontSize: typographyScale.body,
          }}
        >
          {t("categories_shop_all")}
        </Box>
      </CardActionArea>
    </Box>
  );
};

const CategoriesSection = ({ categories }: { categories: CategoryTile[] }) => {
  const t = useTranslations("home");
  const locale = useLocale();
  const categoryCarouselRef = useRef<HTMLDivElement>(null);

  const scrollCategoryLeft = () => {
    if (categoryCarouselRef.current) {
      const itemWidth =
        window.innerWidth >= 900 ? 220 : window.innerWidth >= 600 ? 190 : 160;
      categoryCarouselRef.current.scrollBy({
        left: -itemWidth * 2,
        behavior: "smooth",
      });
    }
  };

  const scrollCategoryRight = () => {
    if (categoryCarouselRef.current) {
      const itemWidth =
        window.innerWidth >= 900 ? 220 : window.innerWidth >= 600 ? 190 : 160;
      categoryCarouselRef.current.scrollBy({
        left: itemWidth * 2,
        behavior: "smooth",
      });
    }
  };

  return (
    <SectionContainer only="desktop">
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          mb: 3,
        }}
      >
        <SectionHeading>{t("categories_title")}</SectionHeading>
        <Box sx={{ display: "flex", gap: 1 }}>
          <IconButton
            aria-label="Scroll categories left"
            onClick={scrollCategoryLeft}
            sx={{ border: "1px solid", borderColor: "grey.300" }}
            size="large"
          >
            <ChevronLeft />
          </IconButton>
          <IconButton
            aria-label="Scroll categories right"
            onClick={scrollCategoryRight}
            sx={{ border: "1px solid", borderColor: "grey.300" }}
            size="large"
          >
            <ChevronRight />
          </IconButton>
        </Box>
      </Box>
      <Box
        ref={categoryCarouselRef}
        sx={{
          display: "flex",
          gap: 2,
          overflowX: "auto",
          scrollSnapType: "x mandatory",
          pb: 1,
          "&::-webkit-scrollbar": { height: 8 },
        }}
      >
        {categories.map((cat) => (
          <Box
            key={cat.category_num ?? cat.category_en ?? getCategoryLabel(locale, cat)}
            sx={{
              minWidth: { xs: 160, sm: 190, md: 220 },
              scrollSnapAlign: "start",
              flex: "0 0 auto",
            }}
          >
            <CategoryCard category={cat} locale={locale} />
          </Box>
        ))}
      </Box>
    </SectionContainer>
  );
};

export default CategoriesSection;

