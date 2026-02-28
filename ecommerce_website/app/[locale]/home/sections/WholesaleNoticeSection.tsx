"use client";

// Wholesale notice: static copy clarifying account requirements.

import React from "react";
import { Card, Typography } from "@mui/material";
import { useTranslations } from "next-intl";
import {
  SectionContainer,
  typographyScale,
} from "../ui";

type WholesaleNoticeCardProps = {
  headingLevel?: "h2" | "h3";
};

const WholesaleNoticeCard = ({ headingLevel = "h2" }: WholesaleNoticeCardProps) => {
  const t = useTranslations("home");

  return (
    <Card
      sx={{
        backgroundColor: "primary.50",
        border: "1px solid",
        borderColor: "primary.200",
        p: { xs: 2, md: 3 },
      }}
    >
      <Typography
        component={headingLevel}
        variant="h4"
        sx={{
          mb: 1.5,
          fontWeight: 600,
          fontSize: typographyScale.heading,
        }}
      >
        {t("wholesale_notice_title")}
      </Typography>
      <Typography
        variant="body1"
        paragraph
        sx={{ fontSize: typographyScale.body }}
      >
        {t("wholesale_notice_desc1")}
      </Typography>
      <Typography variant="body2" color="text.secondary" display={{ xs: "none", md: "block" }}>
        {t("wholesale_notice_desc2")}
      </Typography>
    </Card>
  );
};

const WholesaleNoticeSection = () => (
  <SectionContainer only="desktop">
    <WholesaleNoticeCard />
  </SectionContainer>
);

export default WholesaleNoticeSection;
export { WholesaleNoticeCard };

