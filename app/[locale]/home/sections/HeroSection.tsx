"use client";

// Hero: background image + primary/secondary CTAs driven by computed props.

import React from "react";
import { Box, Button, Chip, Container, Typography } from "@mui/material";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { typographyScale } from "../ui";
import type { TrustChipConfig } from "@/lib/i18n-overrides.server";

type HeroSectionProps = {
  primaryCtaHref: string;
  primaryCtaLabel: string;
  secondaryCtaHref: string;
  secondaryCtaLabel: string;
  trustChipConfig: TrustChipConfig;
};

const TOPBAR_HEIGHT = 64;
const TOPBAR_OFFSET = `calc(${TOPBAR_HEIGHT}px + 5px)`;

const HeroSection = ({
  primaryCtaHref,
  primaryCtaLabel,
  secondaryCtaHref,
  secondaryCtaLabel,
  trustChipConfig,
}: HeroSectionProps) => {
  const t = useTranslations("home");
  const trustPillSx = {
    // Soften trust pills to keep them supportive rather than dominant.
    backgroundColor: "rgba(255,255,255,0.08)",
    border: "none",
    backdropFilter: "blur(8px)",
    color: "rgba(255,255,255,0.82)",
    fontWeight: 500,
    borderRadius: "999px",
    boxShadow: "none",
    letterSpacing: "+0.01em",
    px: 1.5,
    "&:hover": {
      backgroundColor: "rgba(255,255,255,0.08)",
    },
    "& .MuiChip-label": {
      px: 0.5,
    },
  };

  return (
    <Box
      sx={{
        minHeight: { xs: "56vh", md: "70vh" },
        position: "relative",
        backgroundColor: "grey.100",
        display: "flex",
        alignItems: "center",
        marginTop: `calc(-1 * ${TOPBAR_OFFSET})`, // allow the hero image to extend beneath the sticky topbar
        paddingTop: TOPBAR_OFFSET,
      }}
    >
      <Image
        src="/hero.jpg"
        alt={t("hero_alt")}
        fill
        sizes="100vw"
        quality={85}
        style={{ objectFit: "cover", objectPosition: "center 10%" }}
        priority
      />
      <Box
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          // Use a single, directional overlay for contrast without muddying the photo.
          background:
            "linear-gradient(110deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.35) 55%, rgba(0,0,0,0.2) 100%)",
        }}
      />
      <Container
        maxWidth="lg"
        sx={{
          position: "relative",
          zIndex: 1,
          // Constrain the text block so it stays efficient on large screens.
          maxWidth: { md: 900, lg: 980 },
          py: { xs: 4, md: 6 },
        }}
      >
        <Typography
          component="h1"
          sx={{
            color: "white",
            // Reduce shadow reliance so type reads cleanly over the overlay.
            textShadow: "0 1px 2px rgba(0,0,0,0.25)",
            fontWeight: 600,
            marginBottom: 1.5,
            fontSize: typographyScale.heroTitle,
            lineHeight: { xs: 1.15, md: 1.1 },
            letterSpacing: "-0.01em",
          }}
        >
          {t("hero_h1")}
        </Typography>
        <Typography
          sx={{
            color: "rgba(255,255,255,0.88)",
            // Tighten subtitle width for a clearer hierarchy on desktop.
            maxWidth: { xs: "100%", md: "56ch", lg: "60ch" },
            mb: 2,
            fontSize: typographyScale.heroSubtitle,
            fontWeight: 400,
            lineHeight: 1.45,
          }}
        >
          {t("hero_subhead")}
        </Typography>

        <Box
          sx={{
            // Keep trust evidence visible without scroll on mobile.
            display: "flex",
            gap: 1,
            flexWrap: { xs: "wrap", md: "nowrap" },
            overflowX: "visible",
            mb: 8,
          }}
        >
          {trustChipConfig.trust_years && (
            <Chip 
              label={t("trust_years")} 
              sx={{ ...trustPillSx, fontSize: typographyScale.chip }} 
            />
          )}
          {trustChipConfig.trust_area && (
            <Chip
              label={t("trust_area")}
              sx={{
                ...trustPillSx,
                fontSize: typographyScale.chip,
                display: { xs: "none", md: "inline-flex" },
              }}
            />
          )}
          {trustChipConfig.trust_certified && (
            <Chip
              label={t("trust_certified")}
              sx={{
                ...trustPillSx,
                fontSize: typographyScale.chip,
                display: { xs: "none", md: "inline-flex" },
              }}
            />
          )}
          {trustChipConfig.service_languages && (
            <Chip
              label={t("service_languages")}
              sx={{
                ...trustPillSx,
                fontSize: typographyScale.chip,
                display: { xs: "none", lg: "inline-flex" },
              }}
            />
          )}
        </Box>

        <Box
          sx={{
            display: { xs: "grid", md: "flex" },
            gridTemplateColumns: "1fr",
            // Normalize CTA spacing to feel efficient, not chunky.
            gap: 1.5,
            marginBottom: 4,
          }}
        >
          <Button
            variant="contained"
            size="large"
            component={Link}
            href={primaryCtaHref}
            fullWidth
            sx={{
              fontSize: typographyScale.primaryCta,
              py: { xs: 1.25, md: 1.5 },
              px: { xs: 2.5, md: 3 },
              fontWeight: 600,
              textTransform: "none",
              display: { xs: "inline-flex", md: "none" },
              maxHeight: "48px",
            }}
          >
            {primaryCtaLabel}
          </Button>
          <Button
            variant="text"
            size="large"
            component={Link}
            href={secondaryCtaHref}
            fullWidth
            sx={{
              color: "white",
              fontSize: typographyScale.heroSecondary,
              fontWeight: 600,
              textTransform: "none",
              px: 1.5,
              py: 1,
              "&:hover": {
                backgroundColor: "rgba(255,255,255,0.1)",
              },
              display: { xs: "inline-flex", md: "none" },
            }}
          >
            {secondaryCtaLabel}
          </Button>
          <Button
            variant="contained"
            size="large"
            component={Link}
            href={primaryCtaHref}
            sx={{
              fontSize: typographyScale.primaryCta,
              py: { xs: 1.25, md: 1.5 },
              px: { xs: 2.5, md: 3 },
              fontWeight: 600,
              textTransform: "none",
              display: { xs: "none", md: "inline-flex" },
              backgroundColor: "primary.main",
              "&:hover": { backgroundColor: "primary.dark" },
            }}
          >
            {primaryCtaLabel}
          </Button>
          <Button
            variant="text"
            size="large"
            component={Link}
            href={secondaryCtaHref}
            sx={{
              display: { xs: "none", md: "inline-flex" },
              color: "white",
              fontSize: typographyScale.heroSecondary,
              fontWeight: 600,
              textTransform: "none",
              px: 1.5,
              py: 1,
              "&:hover": {
                backgroundColor: "rgba(255,255,255,0.1)",
              },
            }}
          >
            {secondaryCtaLabel}
          </Button>
        </Box>
        <Box
          sx={{
            display: { xs: "flex", md: "none" },
            alignItems: "center",
            mt: 2,
          }}
        >
          <Typography
            variant="caption"
            sx={{
              color: "rgba(255,255,255,0.9)",
              textAlign: "center",
              width: "100%",
            }}
          >
            {t("wholesale_notice_brief")}
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};

export default HeroSection;
