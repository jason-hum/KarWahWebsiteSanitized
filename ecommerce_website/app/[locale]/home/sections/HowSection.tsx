"use client";

// "How it works" cards: static copy translated on render.

import React from "react";
import { Box, Card, CardContent, Grid, Link } from "@mui/material";
import {
  StorefrontOutlined,
  CheckCircleOutline,
  LocalShippingOutlined,
} from "@mui/icons-material";
import { useTranslations } from "next-intl";
import {
  SectionContainer,
  SectionHeading,
  outlinedCardSx,
  typographyScale,
} from "../ui";

const HowSection = () => {
  const t = useTranslations("home");
  const steps = [
    {
      icon: <StorefrontOutlined fontSize="large" />,
      title: t("how_request_title"),
      desc: t("how_request_desc"),
      href: "/request-account",
    },
    {
      icon: <CheckCircleOutline fontSize="large" />,
      title: t("how_approval_title"),
      desc: t("how_approval_desc"),
    },
    {
      icon: <LocalShippingOutlined fontSize="large" />,
      title: t("how_cutoff_title"),
      desc: t("how_cutoff_desc"),
    },
  ];

  return (
    <Box sx={{ backgroundColor: "background.paper" }}>
      <SectionContainer>
        <SectionHeading sx={{ mb: 3 }}>{t("how_title")}</SectionHeading>
        <Grid container spacing={{ xs: 1.5, md: 2 }}>
          {steps.map((step, idx) => (
            <Grid size={{ xs: 12, sm: 4 }} key={`${step.title}-${idx}`}>
              <Card
                variant="outlined"
                sx={{
                  height: "100%",
                  ...outlinedCardSx,
                  borderRadius: 2,
                }}
              >
                {step.href ? (
                  <Link
                    href={step.href}
                    underline="none"
                    sx={{
                      display: "block",
                      color: "inherit",
                      "&:hover": { textDecoration: "none" },
                      "&:active .how-card-content": {
                        transform: "scale(0.99)",
                      },
                    }}
                  >
                    <CardContent
                      className="how-card-content"
                      sx={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        textAlign: "center",
                        gap: 1,
                        px: { xs: 1.5, md: 2 },
                        py: { xs: 2, md: 3 },
                        minHeight: { xs: 140, md: 200 },
                        fontSize: typographyScale.body,
                        transition: "transform 120ms ease",
                      }}
                    >
                      <Box sx={{ color: "primary.main" }}>{step.icon}</Box>
                      <Box
                        component="h3"
                        sx={{
                          margin: 0,
                          fontWeight: 600,
                          fontSize: typographyScale.heading,
                        }}
                      >
                        {step.title}
                      </Box>
                      <Box
                        component="p"
                        sx={{
                          margin: 0,
                          color: "text.secondary",
                          fontSize: typographyScale.body,
                        }}
                      >
                        {step.desc}
                      </Box>
                    </CardContent>
                  </Link>
                ) : (
                  <CardContent
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      textAlign: "center",
                      gap: 1,
                      px: { xs: 1.5, md: 2 },
                      py: { xs: 2, md: 3 },
                      minHeight: { xs: 140, md: 200 },
                      fontSize: typographyScale.body,
                    }}
                  >
                    <Box sx={{ color: "primary.main" }}>{step.icon}</Box>
                    <Box
                      component="h3"
                      sx={{
                        margin: 0,
                        fontWeight: 600,
                        fontSize: typographyScale.heading,
                      }}
                    >
                      {step.title}
                    </Box>
                    <Box
                      component="p"
                      sx={{
                        margin: 0,
                        color: "text.secondary",
                        fontSize: typographyScale.body,
                      }}
                    >
                      {step.desc}
                    </Box>
                  </CardContent>
                )}
              </Card>
            </Grid>
          ))}
        </Grid>
      </SectionContainer>
    </Box>
  );
};

export default HowSection;
