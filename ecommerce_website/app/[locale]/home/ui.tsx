"use client";

// Shared visual primitives for the home page sections to keep styling consistent.

import React from "react";
import { Box, Container, Divider, Typography } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";

export const typographyScale = {
  heading: { xs: "0.9rem", md: "1.1rem" },
  body: { xs: "0.8rem", md: "0.95rem" },
  chip: { xs: "0.75rem", md: "0.875rem" },
  heroTitle: { xs: "1.7rem", sm: "2.2rem", md: "3rem" },
  heroSubtitle: { xs: "0.98rem", md: "1.05rem" },
  heroSecondary: { xs: "0.95rem", md: "1rem" },
  primaryCta: { xs: "1rem", md: "1.125rem" },
};

export const sectionTitleFontSize = { xs: "1.25rem", md: "1.5rem" };
export const sectionPadding = { xs: 3, md: 6 };
export const outlinedCardSx = { borderColor: "grey.200" };
export const focusVisibleSx = {
  "&.Mui-focusVisible": {
    outline: (theme: Theme) => `3px solid ${theme.palette.primary.main}`,
    outlineOffset: 2,
  },
};

type SectionHeadingProps = {
  children: React.ReactNode;
  component?: React.ElementType;
  variant?: "h4" | "h5";
  sx?: SxProps<Theme>;
};

export const SectionHeading = ({
  children,
  component = "h2",
  variant = "h4",
  sx,
}: SectionHeadingProps) => (
  <Typography
    component={component}
    variant={variant}
    sx={{ fontWeight: 600, fontSize: sectionTitleFontSize, ...sx }}
  >
    {children}
  </Typography>
);

type SectionContainerProps = React.ComponentProps<typeof Container> & {
  only?: "desktop" | "mobile";
};

export const SectionContainer = ({
  only,
  sx,
  children,
  ...containerProps
}: SectionContainerProps) => (
  <Container
    sx={{
      py: sectionPadding,
      display:
        only === "mobile"
          ? { xs: "block", md: "none" }
          : only === "desktop"
          ? { xs: "none", md: "block" }
          : undefined,
      ...sx,
    }}
    {...containerProps}
  >
    {children}
  </Container>
);

type LogisticsDetailsListProps = {
  items: { label: string; value: string }[];
  headingSx?: SxProps<Theme>;
  valueSx?: SxProps<Theme>;
  showDividers?: boolean;
};

export const LogisticsDetailsList = ({
  items,
  headingSx,
  valueSx,
  showDividers = false,
}: LogisticsDetailsListProps) => (
  <Box>
    {items.map((item, idx) => (
      <Box key={item.label} sx={{ py: showDividers ? 1 : 0 }}>
        <Typography
          variant="subtitle2"
          sx={{
            fontWeight: 600,
            fontSize: typographyScale.heading,
            ...headingSx,
          }}
        >
          {item.label}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={valueSx}
        >
          {item.value}
        </Typography>
        {showDividers && idx < items.length - 1 && <Divider sx={{ mt: 1.5 }} />}
      </Box>
    ))}
  </Box>
);

