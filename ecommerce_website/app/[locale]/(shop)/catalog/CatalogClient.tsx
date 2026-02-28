"use client";

import { useCallback, useState } from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import ProductCard from "@/components/ui/ProductCard";
import ProductCompactRow from "@/components/ui/ProductCompactRow";
import CatalogControlBar from "@/components/ui/CatalogControlBar";
import FilterChips from "@/components/ui/FilterChips";
import CatalogPagination from "@/components/ui/CatalogPagination";
import type { ProductClient } from "@/types/client-product";
import { ViewMode } from "@/components/ui/ViewToggle";
import { useTranslations } from "next-intl";
import ProductRequestDialog from "@/components/catalog/ProductRequestDialog";

interface Category {
  category_en: string | null;
  category_fr: string | null;
  category_zh: string | null;
  category_num: string | null;
}

interface Brand {
  brand_en: string | null;
  brand_fr: string | null;
  brand_zh: string | null;
}

interface CategoryBrandPair {
  category_en: string;
  brand_en: string;
}

interface CatalogClientProps {
  products: ProductClient[];
  categories: Category[];
  brands: Brand[];
  categoryBrandPairs: CategoryBrandPair[];
  categoryToBrandsMap: Record<string, string[]>;
  brandToCategoriesMap: Record<string, string[]>;
  isAuth: boolean;
  canRequestProduct: boolean;
  defaultCategory?: string;
  defaultBrand?: string;
  defaultSearch?: string;
  defaultSort: "default" | "az" | "za";
  page: number;
  totalPages: number;
  total: number;
}

export default function CatalogClient({
  products,
  categories,
  brands,
  categoryBrandPairs,
  categoryToBrandsMap,
  brandToCategoriesMap,
  isAuth,
  canRequestProduct,
  defaultCategory = "",
  defaultBrand = "",
  defaultSearch = "",
  defaultSort,
  page,
  totalPages,
  total,
}: CatalogClientProps) {
  const tEmpty = useTranslations("catalog.empty_state");
  // View mode state managed on client - persisted via ViewToggle component
  const [viewMode, setViewMode] = useState<ViewMode>("standard");
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);

  // Memoize callback to prevent unnecessary re-renders
  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
  }, []);

  const trimmedSearch = defaultSearch.trim();
  const emptyTitle = trimmedSearch
    ? tEmpty("title", { query: trimmedSearch })
    : tEmpty("title_generic");

  const emptyState = (
    <Stack
      spacing={1.5}
      alignItems="center"
      sx={{ py: { xs: 4, md: 5 }, px: 2, width: "100%" }}
    >
      <Typography variant="h6" sx={{ textAlign: "center", fontWeight: 700 }}>
        {emptyTitle}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center" }}>
        {tEmpty("suggestion_spelling")} / {tEmpty("suggestion_filters")}
      </Typography>
      {canRequestProduct ? (
        <Box
          sx={{
            mt: 1.5,
            width: "100%",
            maxWidth: 520,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2,
            bgcolor: "background.paper",
            px: { xs: 2, sm: 3 },
            py: 2,
            textAlign: "left",
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            {tEmpty("help_headline")}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {tEmpty("help_body")}
          </Typography>
          <Button
            variant="text"
            size="small"
            onClick={() => setRequestDialogOpen(true)}
            sx={{ mt: 1, px: 0 }}
          >
            {tEmpty("help_cta")}
          </Button>
        </Box>
      ) : null}
    </Stack>
  );

  return (
    <>
      {/* Unified control bar with filters, sort, search, and view toggle */}
      <CatalogControlBar
        categories={categories}
        brands={brands}
        categoryBrandPairs={categoryBrandPairs}
        categoryToBrandsMap={categoryToBrandsMap}
        brandToCategoriesMap={brandToCategoriesMap}
        defaultCategory={defaultCategory}
        defaultBrand={defaultBrand}
        defaultSearch={defaultSearch}
        defaultSort={defaultSort}
        onViewModeChange={handleViewModeChange}
      />

      {/* Active filter chips */}
      <FilterChips
        category={defaultCategory}
        brand={defaultBrand}
        q={defaultSearch}
        sort={defaultSort}
        categories={categories}
        brands={brands}
      />

      {/* Product grid or compact list based on view mode */}
      {viewMode === "standard" ? (
        // Standard 2-column layout
        <Grid
          container
          sx={{
            mt: 1.25,
            display: "flex",
            flexWrap: "wrap",
            gap: { xs: 1, md: 2 },
            justifyContent: "center",
          }}
        >
          {products.length > 0 ? (
            products.map((p, index) => (
              <Grid
                key={p.item_number}
                sx={{
                  // mobile: full row
                  flex: "1 1 100%",
                  maxWidth: 720,
                  width: "100%",

                  // md+: allow 2 cols
                  "@media (min-width: 900px)": {
                    flex: "0 1 calc(50% - 16px)",
                    maxWidth: "calc(50% - 16px)",
                  },
                }}
              >
                <ProductCard
                  product={p}
                  isAuth={isAuth}
                  priority={index < 6}
                  productReferrer="catalog"
                />
              </Grid>
            ))
          ) : (
            <Grid sx={{ flex: "1 1 100%", maxWidth: 720, width: "100%" }}>
              {emptyState}
            </Grid>
          )}
        </Grid>
      ) : (
        // Compact single-column layout optimized for fast scanning
        <Box
          sx={{
            mt: 1.25,
            maxWidth: 980,
            mx: "auto",
            overflow: "hidden",
            borderRadius: 3,
            border: "1px solid",
            borderColor: "divider",
            bgcolor: "background.paper",
            background: (theme) =>
              `linear-gradient(135deg, ${theme.palette.primary.light}10, ${theme.palette.secondary.light}08)`,
            boxShadow: "0 1px 0 rgba(17,24,39,0.04), 0 18px 50px rgba(17,24,39,0.06)",
          }}
        >
          {products.length > 0 ? (
            <Stack
              sx={{
                backgroundColor: "rgba(255,255,255,0.75)",
                backdropFilter: "blur(8px)",
              }}
            >
              {products.map((p, idx) => (
                <ProductCompactRow
                  key={p.item_number}
                  product={p}
                  isLast={idx === products.length - 1}
                  priority={idx < 6}
                  referrer="catalog"
                />
              ))}
            </Stack>
          ) : (
            <Box sx={{ py: { xs: 3, md: 4 }, px: { xs: 1.5, sm: 2 } }}>
              {emptyState}
            </Box>
          )}
        </Box>
      )}

      {/* Pagination with x–y of n format */}
      <CatalogPagination
        page={page}
        totalPages={totalPages}
        total={total}
        q={defaultSearch}
        category={defaultCategory}
        brand={defaultBrand}
        sort={defaultSort}
      />
      {canRequestProduct ? (
        <ProductRequestDialog
          open={requestDialogOpen}
          onClose={() => setRequestDialogOpen(false)}
          initialProductName={trimmedSearch}
          searchQuery={trimmedSearch}
        />
      ) : null}
    </>
  );
}
