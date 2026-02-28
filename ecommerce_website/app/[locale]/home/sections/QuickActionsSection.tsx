"use client";

// Quick actions: hook derives CTAs from auth-aware reorder href.

import React from "react";
import { Card, CardActionArea, Grid, Typography } from "@mui/material";
import {
  StorefrontOutlined,
  HistoryOutlined,
  LocalOfferOutlined,
  LocalShippingOutlined,
} from "@mui/icons-material";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  SectionContainer,
  SectionHeading,
  focusVisibleSx,
  outlinedCardSx,
  typographyScale,
} from "../ui";

export type QuickAction = {
  icon: React.ReactNode;
  label: string;
  href: string;
};

export const useQuickActions = (reorderHref: string) => {
  const t = useTranslations("home");
  return [
    {
      icon: <StorefrontOutlined fontSize="large" />,
      label: t("quick_action_catalog"),
      href: "/catalog",
    },
    {
      icon: <HistoryOutlined fontSize="large" />,
      label: t("quick_action_reorder"),
      href: reorderHref,
    },
    {
      icon: <LocalOfferOutlined fontSize="large" />,
      label: t("quick_action_specials"),
      href: "/promotions",
    },
    {
      icon: <LocalShippingOutlined fontSize="large" />,
      label: t("quick_action_delivery"),
      href: "#logistics",
    },
  ] as QuickAction[];
};

export const QuickActionsGrid = ({
  quickActions,
  dense = false,
}: {
  quickActions: QuickAction[];
  dense?: boolean;
}) => (
  <Grid container spacing={dense ? 1.5 : 2}>
    {quickActions.map((action, idx) => (
      <Grid
        size={{ xs: dense ? 6 : 12, sm: dense ? 6 : 6, md: 3 }}
        key={`${action.label}-${idx}`}
      >
        <Card
          variant="outlined"
          sx={{
            height: "100%",
            ...outlinedCardSx,
          }}
        >
          <CardActionArea
            component={Link}
            href={action.href}
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 1,
              py: { xs: 2.5, md: 3 },
              px: 2,
              minHeight: dense ? { xs: 120, md: 150 } : { xs: 150, md: 180 },
              ...focusVisibleSx,
            }}
          >
            <Typography component="span" sx={{ color: "primary.main" }}>
              {action.icon}
            </Typography>
            <Typography
              variant="body1"
              sx={{
                fontWeight: 600,
                fontSize: typographyScale.heading,
                textAlign: "center",
              }}
            >
              {action.label}
            </Typography>
          </CardActionArea>
        </Card>
      </Grid>
    ))}
  </Grid>
);

const QuickActionsSection = ({ reorderHref }: { reorderHref: string }) => {
  const quickActions = useQuickActions(reorderHref);
  const t = useTranslations("home");

  return (
    <SectionContainer only="desktop">
      <SectionHeading sx={{ mb: 3 }}>
        {t("quick_actions_title")}
      </SectionHeading>
      <QuickActionsGrid quickActions={quickActions} />
    </SectionContainer>
  );
};

export default QuickActionsSection;

