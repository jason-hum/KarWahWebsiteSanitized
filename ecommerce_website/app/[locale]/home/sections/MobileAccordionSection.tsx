"use client";

// Mobile accordion bundles why/proof/quick actions + mobile grids.

import React from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Typography,
} from "@mui/material";
import { ExpandMore } from "@mui/icons-material";
import { useTranslations } from "next-intl";
import { SectionContainer } from "../ui";
import { useQuickActions, QuickActionsGrid } from "./QuickActionsSection";
import { useProofCards, ProofCards } from "./ProofSection";
import { MobileCategoriesGrid, CategoryTile } from "./CategoriesSection";
import { MobileBrandsGrid, Brand } from "./BrandsSection";
import { WhyChooseList } from "./WhySection";

type MobileAccordionSectionProps = {
  reorderHref: string;
  categories: CategoryTile[];
  brands: Brand[];
};

const MobileAccordionSection = ({
  reorderHref,
  categories,
  brands,
}: MobileAccordionSectionProps) => {
  const t = useTranslations("home");
  const quickActions = useQuickActions(reorderHref);
  const proofCards = useProofCards();

  return (
    <SectionContainer only="mobile">
      <Accordion defaultExpanded>
        <AccordionSummary
          expandIcon={<ExpandMore />}
          sx={{ "& .MuiAccordionSummary-content": { alignItems: "center" } }}
        >
          <Typography
            component="h2"
            variant="h5"
            sx={{ fontWeight: 600 }}
          >
            {t("why_title")}
          </Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            <Box>
              <WhyChooseList />
            </Box>
            <Box>
              <Typography
                component="h2"
                variant="h5"
                sx={{ fontWeight: 600, mb: 1 }}
              >
                {t("proof_title")}
              </Typography>
              <ProofCards proofCards={proofCards} dense />
            </Box>
            <Box>
              <Typography
                component="h2"
                variant="h5"
                sx={{ fontWeight: 600, mb: 1 }}
              >
                {t("quick_actions_title")}
              </Typography>
              <QuickActionsGrid quickActions={quickActions} dense />
            </Box>
            <MobileCategoriesGrid categories={categories} />
            <MobileBrandsGrid brands={brands} />
          </Box>
        </AccordionDetails>
      </Accordion>
    </SectionContainer>
  );
};

export default MobileAccordionSection;

