"use client";

// Social proof cards: translated copy only, no external data.

import React from "react";
import { Card, CardContent, Grid, Typography } from "@mui/material";
import { useTranslations } from "next-intl";
import { SectionContainer, SectionHeading, outlinedCardSx, typographyScale } from "../ui";

export type ProofCard = {
  name: string;
  cuisine: string;
  area: string;
  outcome: string;
};

export const useProofCards = (): ProofCard[] => {
  const t = useTranslations("home");
  return [
    {
      name: t("proof_card1_name"),
      cuisine: t("proof_card1_cuisine"),
      area: t("proof_card1_area"),
      outcome: t("proof_card1_outcome"),
    },
    {
      name: t("proof_card2_name"),
      cuisine: t("proof_card2_cuisine"),
      area: t("proof_card2_area"),
      outcome: t("proof_card2_outcome"),
    },
    {
      name: t("proof_card3_name"),
      cuisine: t("proof_card3_cuisine"),
      area: t("proof_card3_area"),
      outcome: t("proof_card3_outcome"),
    },
  ];
};

export const ProofCards = ({
  proofCards,
  dense = false,
}: {
  proofCards: ProofCard[];
  dense?: boolean;
}) => (
  <Grid container spacing={dense ? 1.5 : 2}>
    {proofCards.map((card, idx) => (
      <Grid
        size={{ xs: 12, sm: dense ? 12 : 6, md: 4 }}
        key={`${card.name}-${idx}`}
      >
        <Card
          variant="outlined"
          sx={{
            height: "100%",
            ...outlinedCardSx,
          }}
        >
          <CardContent>
            <Typography
              variant="h6"
              sx={{
                mb: 0.5,
                fontWeight: 600,
                fontSize: typographyScale.heading,
              }}
            >
              {card.name}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                letterSpacing: 0.2,
                mb: 0.25,
                fontSize: typographyScale.body,
              }}
            >
              {card.area}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mb: 1, fontSize: typographyScale.body }}
            >
              {card.cuisine}
            </Typography>
            <Typography
              variant="body1"
              sx={{
                fontWeight: 600,
                fontSize: typographyScale.body,
              }}
            >
              {card.outcome}
            </Typography>
          </CardContent>
        </Card>
      </Grid>
    ))}
  </Grid>
);

const ProofSection = () => {
  const t = useTranslations("home");
  const proofCards = useProofCards();

  return (
    <SectionContainer only="desktop">
      <SectionHeading sx={{ mb: 2 }}>{t("proof_title")}</SectionHeading>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {t("proof_subtitle")}
      </Typography>
      <ProofCards proofCards={proofCards} />
    </SectionContainer>
  );
};

export default ProofSection;

