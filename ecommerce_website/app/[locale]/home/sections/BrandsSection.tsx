"use client";

// Brands: desktop carousel with local scroll state; mobile grid fallback.

import React, { useEffect, useRef, useState } from "react";
import { Box, Button, IconButton, Typography } from "@mui/material";
import { ChevronLeft, ChevronRight } from "@mui/icons-material";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { SectionContainer, SectionHeading, sectionPadding } from "../ui";

export type Brand = { src: string; alt: string };

export const MobileBrandsGrid = ({ brands }: { brands: Brand[] }) => {
  const t = useTranslations("home");
  const showSkeleton = brands.length === 0;
  const [expanded, setExpanded] = useState(false);
  const collapsedCount = 6;
  const visibleBrands = expanded ? brands : brands.slice(0, collapsedCount);
  const canToggle = !showSkeleton && brands.length > collapsedCount;

  return (
    <Box sx={{ display: { xs: "block", md: "none" }, mt: 3 }}>
      <Typography component="h3" variant="h5" sx={{ mb: 2, fontWeight: 600 }}>
        {t("our_brands")}
      </Typography>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(3, 1fr)", sm: "repeat(4, 1fr)" },
          gap: 1.5,
        }}
      >
        {showSkeleton
          ? Array.from({ length: 8 }).map((_, idx) => (
              <Box
                key={`brand-mobile-${idx}`}
                sx={{
                  height: 64,
                  backgroundColor: "grey.200",
                  borderRadius: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  p: 1,
                  border: "1px solid",
                  borderColor: "grey.200",
                }}
              />
            ))
          : visibleBrands.map((brand, idx) => (
              <Box
                key={`brand-mobile-${idx}`}
                sx={{
                  height: 64,
                  backgroundColor: "grey.50",
                  borderRadius: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  p: 1,
                  border: "1px solid",
                  borderColor: "grey.200",
                }}
              >
                <Image
                  src={brand.src}
                  alt={brand.alt}
                  width={120}
                  height={60}
                  style={{
                    maxWidth: "100%",
                    maxHeight: "44px",
                    width: "auto",
                    height: "auto",
                    objectFit: "contain",
                    opacity: 0.9,
                  }}
                />
              </Box>
            ))}
      </Box>
      {canToggle && (
        <Button
          variant="outlined"
          size="medium"
          onClick={() => setExpanded((prev) => !prev)}
          sx={{
            mt: 2,
            width: "100%",
            fontWeight: 600,
            textTransform: "none",
            borderColor: "grey.300",
          }}
        >
          {expanded ? t("brands_show_less") : t("brands_show_more")}
        </Button>
      )}
    </Box>
  );
};

const BrandsSection = ({ brands }: { brands: Brand[] }) => {
  const t = useTranslations("home");
  const carouselRef = useRef<HTMLDivElement>(null);
  const scrollRafRef = useRef<number | null>(null);
  const [currentScroll, setCurrentScroll] = useState(0);
  const [maxScroll, setMaxScroll] = useState(0);

  const isCarouselAtStart = currentScroll <= 2;
  const isCarouselAtEnd = currentScroll >= maxScroll - 2;

  useEffect(() => {
    const updateDimensions = () => {
      if (carouselRef.current) {
        setMaxScroll(
          carouselRef.current.scrollWidth - carouselRef.current.clientWidth
        );
      }
    };

    const handleScroll = () => {
      if (scrollRafRef.current) {
        cancelAnimationFrame(scrollRafRef.current);
      }
      scrollRafRef.current = requestAnimationFrame(() => {
        if (carouselRef.current) {
          setCurrentScroll(carouselRef.current.scrollLeft);
        }
      });
    };

    const carousel = carouselRef.current;
    if (!carousel) {
      return () => {
        if (scrollRafRef.current) {
          cancelAnimationFrame(scrollRafRef.current);
        }
      };
    }

    setCurrentScroll(carousel.scrollLeft);
    updateDimensions();
    carousel.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", updateDimensions);

    return () => {
      carousel.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", updateDimensions);
      if (scrollRafRef.current) {
        cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (carouselRef.current) {
      setCurrentScroll(carouselRef.current.scrollLeft);
      setMaxScroll(
        carouselRef.current.scrollWidth - carouselRef.current.clientWidth
      );
    }
  }, [brands]);

  const scrollLeft = () => {
    if (carouselRef.current) {
      const itemWidth =
        window.innerWidth >= 900 ? 180 : window.innerWidth >= 600 ? 150 : 120;
      const currentPos = carouselRef.current.scrollLeft;
      const newScroll = Math.max(0, currentPos - itemWidth * 3);
      carouselRef.current.scrollTo({
        left: newScroll,
        behavior: "smooth",
      });
    }
  };

  const scrollRight = () => {
    if (carouselRef.current) {
      const itemWidth =
        window.innerWidth >= 900 ? 180 : window.innerWidth >= 600 ? 150 : 120;
      const maxScroll =
        carouselRef.current.scrollWidth - carouselRef.current.clientWidth;
      const currentPos = carouselRef.current.scrollLeft;
      const newScroll = Math.min(maxScroll, currentPos + itemWidth * 3);
      carouselRef.current.scrollTo({
        left: newScroll,
        behavior: "smooth",
      });
    }
  };

  return (
    <Box
      sx={{
        backgroundColor: "background.paper",
        py: sectionPadding,
        display: { xs: "none", md: "block" },
      }}
    >
      <SectionContainer>
        <SectionHeading sx={{ mb: 3 }}>{t("our_brands")}</SectionHeading>
        <Box
          sx={{
            position: "relative",
            display: "flex",
            alignItems: "center",
          }}
        >
          <IconButton
            onClick={scrollLeft}
            sx={{
              position: "absolute",
              left: 0,
              zIndex: 2,
              backgroundColor: "rgba(255, 255, 255, 0.95)",
              border: "1px solid",
              borderColor: "grey.200",
              boxShadow: 2,
              "&:hover": {
                backgroundColor: "white",
                borderColor: "primary.light",
              },
              display: { xs: "none", md: "flex" },
            }}
            disabled={isCarouselAtStart}
            aria-label={t("carousel_prev")}
          >
            <ChevronLeft />
          </IconButton>

          <Box
            ref={carouselRef}
            sx={{
              flex: 1,
              overflowX: "auto",
              overflowY: "hidden",
              scrollbarWidth: "none",
              "&::-webkit-scrollbar": { display: "none" },
              scrollBehavior: "smooth",
              position: "relative",
              "&::before, &::after": {
                content: '""',
                position: "absolute",
                top: 0,
                bottom: 0,
                width: "50px",
                zIndex: 1,
                pointerEvents: "none",
              },
              "&::before": {
                left: 0,
                background: "linear-gradient(to right, #f9fafb, transparent)",
              },
              "&::after": {
                right: 0,
                background: "linear-gradient(to left, #f9fafb, transparent)",
              },
            }}
            role="region"
            aria-label={t("our_brands")}
          >
            <Box
              sx={{
                display: "flex",
                gap: 4,
                px: { xs: 2, md: 6 },
                minWidth: "max-content",
              }}
            >
              {brands.map((brand, i) => (
                <Box
                  key={`brand-${i}`}
                  sx={{
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    minWidth: { xs: 120, sm: 150, md: 180 },
                    height: 80,
                  }}
                >
                  <Image
                    src={brand.src}
                    alt={brand.alt}
                    width={200}
                    height={80}
                    style={{
                      maxWidth: "100%",
                      maxHeight: "60px",
                      width: "auto",
                      height: "auto",
                      objectFit: "contain",
                      opacity: 0.8,
                      transition: "opacity 0.3s ease, transform 0.3s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.opacity = "1";
                      e.currentTarget.style.transform = "scale(1.02)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.opacity = "0.8";
                      e.currentTarget.style.transform = "scale(1)";
                    }}
                  />
                </Box>
              ))}
            </Box>
          </Box>

          <IconButton
            onClick={scrollRight}
            sx={{
              position: "absolute",
              right: 0,
              zIndex: 2,
              backgroundColor: "rgba(255, 255, 255, 0.95)",
              border: "1px solid",
              borderColor: "grey.200",
              boxShadow: 2,
              "&:hover": {
                backgroundColor: "white",
                borderColor: "primary.light",
              },
              display: { xs: "none", md: "flex" },
            }}
            disabled={isCarouselAtEnd}
            aria-label={t("carousel_next")}
          >
            <ChevronRight />
          </IconButton>
        </Box>
      </SectionContainer>
    </Box>
  );
};

export default BrandsSection;
