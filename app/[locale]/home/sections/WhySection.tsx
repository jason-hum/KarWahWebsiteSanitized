"use client";

// Why choose us: static reasons list rendered for desktop.

import React from "react";
import { Box, Grid, Typography } from "@mui/material";
import {
  InventoryOutlined,
  AttachMoneyOutlined,
  RestaurantOutlined,
  LocalShippingOutlined,
  SupportAgentOutlined,
} from "@mui/icons-material";
import { useTranslations } from "next-intl";
import { SectionContainer, SectionHeading, typographyScale } from "../ui";

export const WhyChooseList = () => {
  const t = useTranslations("home");
  const reasons = [
    {
      icon: <InventoryOutlined />,
      title: t("why_inventory_title"),
      desc: t("why_inventory_desc"),
    },
    {
      icon: <AttachMoneyOutlined />,
      title: t("why_pricing_title"),
      desc: t("why_pricing_desc"),
    },
    {
      icon: <RestaurantOutlined />,
      title: t("why_tailored_title"),
      desc: t("why_tailored_desc"),
    },
    {
      icon: <LocalShippingOutlined />,
      title: t("why_delivery_title"),
      desc: t("why_delivery_desc"),
    },
    {
      icon: <SupportAgentOutlined />,
      title: t("why_support_title"),
      desc: t("why_support_desc"),
    },
  ];

  return (
    <Grid container spacing={3}>
      {reasons.map((item, idx) => (
        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={idx}>
          <Box sx={{ display: "flex", gap: 2 }}>
            <Box sx={{ color: "primary.main", flexShrink: 0 }}>{item.icon}</Box>
            <Box>
              <Typography
                variant="h6"
                sx={{
                  mb: 0.5,
                  fontWeight: 600,
                  fontSize: typographyScale.heading,
                }}
              >
                {item.title}
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ fontSize: typographyScale.body }}
              >
                {item.desc}
              </Typography>
            </Box>
          </Box>
        </Grid>
      ))}
    </Grid>
  );
};

const WhySection = () => {
  const t = useTranslations("home");

  return (
    <Box
      sx={{
        backgroundColor: "grey.50",
        py: 6,
        display: { xs: "none", md: "block" },
      }}
    >
      <SectionContainer>
        <SectionHeading sx={{ mb: 4 }}>{t("why_title")}</SectionHeading>
        <WhyChooseList />
      </SectionContainer>
    </Box>
  );
};

export default WhySection;

