"use client";

// Logistics: shared data passed in; desktop/mobile render paths split.

import React from "react";
import { Box, Button, Card, Grid, Typography } from "@mui/material";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  LogisticsDetailsList,
  SectionContainer,
  SectionHeading,
  sectionPadding,
  typographyScale,
} from "../ui";
import { ContactCard } from "./ContactSection";

export const MobileLogisticsSection = ({ logisticsDetails }: { logisticsDetails: { label: string; value: string }[] }) => {
  const t = useTranslations("home");
  const detailsWithArea = [
    ...logisticsDetails,
    {
      label: t("logistics_area_title"),
      value: t("logistics_area_desc"),
    },
  ];

  return (
    <Box
      id="logistics-mobile"
      sx={{
        backgroundColor: "background.paper",
        display: { xs: "block", md: "none" },
      }}
    >
      <SectionContainer only="mobile">
        <SectionHeading component="h2" variant="h5" sx={{ mb: 2 }}>
          {t("logistics_title")}
        </SectionHeading>
        <Card sx={{ p: 2 }}>
          <LogisticsDetailsList
            items={detailsWithArea}
            headingSx={{ fontSize: typographyScale.heading }}
            valueSx={{ fontSize: typographyScale.body }}
            showDividers
          />
          <Button
            variant="outlined"
            component={Link}
            href="/contact"
            fullWidth
            sx={{ mt: 2, textTransform: "none" }}
          >
            {t("contact_delivery_details")}
          </Button>
        </Card>
      </SectionContainer>
    </Box>
  );
};

export const DesktopLogisticsSection = ({ logisticsDetails }: { logisticsDetails: { label: string; value: string }[] }) => {
  const t = useTranslations("home");
  const detailsWithArea = [
    ...logisticsDetails,
    {
      label: t("logistics_area_title"),
      value: t("logistics_area_desc"),
    },
  ];

  return (
    <Box
      id="logistics"
      sx={{
        backgroundColor: "background.paper",
        py: sectionPadding,
        display: { xs: "none", md: "block" },
      }}
    >
      <SectionContainer>
        <SectionHeading sx={{ mb: 5 }}>
          {t("logistics_title")}
        </SectionHeading>
        <Grid container columnSpacing={4} rowSpacing={5}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card sx={{ p: 3, height: "100%" }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                {t("logistics_delivery_title")}
              </Typography>
              <LogisticsDetailsList
                items={detailsWithArea}
                headingSx={{ fontSize: typographyScale.heading }}
                valueSx={{ fontSize: typographyScale.body }}
              />
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <ContactCard showTitle cardSx={{ height: "100%", p: 3 }} />
          </Grid>
        </Grid>
        {/* <Box sx={{ display: "flex", justifyContent: "center", mt: 4 }}>
          <Button
            variant="outlined"
            component={Link}
            href="/contact"
            sx={{ textTransform: "none" }}
          >
            {t("contact_delivery_details")}
          </Button>
        </Box> */}
      </SectionContainer>
    </Box>
  );
};

const LogisticsSection = () => {
  const t = useTranslations("home");
  const logisticsDetails = [
    {
      label: t("logistics_schedule_label"),
      value: t("logistics_schedule_value"),
    },
    {
      label: t("logistics_cutoff_label"),
      value: t("logistics_cutoff_value"),
    },
    {
      label: t("logistics_minimum_label"),
      value: t("logistics_minimum_value"),
    },
  ];

  return (
    <>
      <MobileLogisticsSection logisticsDetails={logisticsDetails} />
      <DesktopLogisticsSection logisticsDetails={logisticsDetails} />
    </>
  );
};

export default LogisticsSection;
