"use client";

// Orchestrator: render home sections with server-fetched data.

import React from "react";
import { Box } from "@mui/material";
import { useTranslations } from "next-intl";
import HeroSection from "./sections/HeroSection";
import HowSection from "./sections/HowSection";
import QuickActionsSection from "./sections/QuickActionsSection";
import ProofSection from "./sections/ProofSection";
import CategoriesSection from "./sections/CategoriesSection";
import WhySection from "./sections/WhySection";
import BrandsSection from "./sections/BrandsSection";
import WholesaleNoticeSection from "./sections/WholesaleNoticeSection";
import ContactSection from "./sections/ContactSection";
import MobileAccordionSection from "./sections/MobileAccordionSection";
import BlogsSection from "./sections/BlogsSection";
import {
  DesktopLogisticsSection,
  MobileLogisticsSection,
} from "./sections/LogisticsSection";
import FloatingCartButton from "@/components/layout/FloatingCartButton";
import type { TrustChipConfig } from "@/lib/i18n-overrides.server";
import type { Brand, CategoryTile, BlogItem } from "@/lib/homepage-data.server";

const HomePage = ({
  isBuyer,
  isAuthenticated,
  initialCartCount = 0,
  brands,
  categories,
  blogs,
  trustChipConfig,
}: {
  isBuyer: boolean;
  isAuthenticated: boolean;
  initialCartCount?: number;
  brands: Brand[];
  categories: CategoryTile[];
  blogs: BlogItem[];
  trustChipConfig: TrustChipConfig;
}) => {
  const t = useTranslations("home");
  
  // Display first 3 blogs, show "more" if 4 were fetched
  const displayBlogs = blogs.slice(0, 3);
  const hasMoreBlogs = blogs.length > 3;

  const reorderHref = isAuthenticated ? "/orders" : "/login?next=/orders";
  const primaryCtaHref = isAuthenticated ? "/orders" : "/request-account";
  const primaryCtaLabel = isAuthenticated
    ? t("quick_action_reorder")
    : t("cta_request_account");
  const secondaryCtaHref = isAuthenticated ? "/catalog" : "/login";
  const secondaryCtaLabel = isAuthenticated
    ? t("quick_action_catalog")
    : t("cta_login");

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
      <Box sx={{ pb: { xs: 10, md: 0 } }}>
        <HeroSection
          primaryCtaHref={primaryCtaHref}
          primaryCtaLabel={primaryCtaLabel}
          secondaryCtaHref={secondaryCtaHref}
          secondaryCtaLabel={secondaryCtaLabel}
          trustChipConfig={trustChipConfig}
        />

        <MobileLogisticsSection logisticsDetails={logisticsDetails} />
        <HowSection />
        <QuickActionsSection reorderHref={reorderHref} />
        {trustChipConfig.showProofSection && <ProofSection />}
        <CategoriesSection categories={categories} />
        <WhySection />
        <MobileAccordionSection
          reorderHref={reorderHref}
          categories={categories}
          brands={brands}
        />
        <BrandsSection brands={brands} />
        <WholesaleNoticeSection />
        <DesktopLogisticsSection logisticsDetails={logisticsDetails} />
        <ContactSection />
        <BlogsSection items={displayBlogs} showMore={hasMoreBlogs} />
      </Box>

      {/* Floating cart button for mobile */}
      <FloatingCartButton isBuyer={isBuyer} initialCartCount={initialCartCount} />
    </>
  );
};

export default HomePage;
