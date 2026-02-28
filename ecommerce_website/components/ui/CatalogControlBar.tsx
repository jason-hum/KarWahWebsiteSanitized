"use client";

import Box from "@mui/material/Box";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Drawer from "@mui/material/Drawer";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Autocomplete from "@mui/material/Autocomplete";
import { useState, useEffect, useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import CatalogSort from "./CatalogSort";
import ViewToggle, { ViewMode } from "./ViewToggle";
import {
  getProductAutocompleteLabel,
  useProductAutocomplete,
} from "@/components/ui/useProductAutocomplete";
import type { ProductClient } from "@/types/client-product";
import { constructProductSlug } from "@/lib/formatting/sanitizeUrl";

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

interface CatalogControlBarProps {
  categories: Category[];
  brands: Brand[];
  categoryBrandPairs: CategoryBrandPair[];
  categoryToBrandsMap: Record<string, string[]>;
  brandToCategoriesMap: Record<string, string[]>;
  defaultCategory?: string;
  defaultBrand?: string;
  defaultSearch?: string;
  defaultSort: "default" | "az" | "za";
  onViewModeChange: (mode: ViewMode) => void;
}

export default function CatalogControlBar({
  categories,
  brands,
  categoryBrandPairs,
  categoryToBrandsMap,
  brandToCategoriesMap,
  defaultCategory = "",
  defaultBrand = "",
  defaultSearch = "",
  defaultSort,
  onViewModeChange,
}: CatalogControlBarProps) {
  const [category, setCategory] = useState(defaultCategory || "all");
  const [brand, setBrand] = useState(defaultBrand || "all");
  const [searchQuery, setSearchQuery] = useState(defaultSearch);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const router = useRouter();
  const locale = useLocale();
  const tFilters = useTranslations("catalog.filters");
  const tSearch = useTranslations("catalog.search");
  const localeKey = locale.split("-")[0];

  const hasCategoryBrandPairs = categoryBrandPairs.length > 0;

  const { options: searchOptions, loading: searchLoading } = useProductAutocomplete({
    query: searchQuery,
    locale,
    limit: 8,
  });

  const filteredCategories = useMemo(() => {
    if (!hasCategoryBrandPairs || brand === "all") {
      return categories;
    }
    const allowed = brandToCategoriesMap[brand];
    if (!allowed) {
      return categories;
    }
    const allowedSet = new Set(allowed);
    return categories.filter((cat) => cat.category_en && allowedSet.has(cat.category_en));
  }, [brand, brandToCategoriesMap, categories, hasCategoryBrandPairs]);

  const filteredBrands = useMemo(() => {
    if (!hasCategoryBrandPairs || category === "all") {
      return brands;
    }
    const allowed = categoryToBrandsMap[category];
    if (!allowed || allowed.length === 0) {
      return [];
    }
    const allowedSet = new Set(allowed);
    return brands.filter((b) => b.brand_en && allowedSet.has(b.brand_en));
  }, [brands, category, categoryToBrandsMap, hasCategoryBrandPairs]);

  // Sync local state with URL params
  useEffect(() => {
    setCategory(defaultCategory || "all");
  }, [defaultCategory]);

  useEffect(() => {
    setBrand(defaultBrand || "all");
  }, [defaultBrand]);

  useEffect(() => {
    setSearchQuery(defaultSearch);
  }, [defaultSearch]);

  useEffect(() => {
    if (!hasCategoryBrandPairs) return;
    if (category === "all" || brand === "all") return;
    const allowedBrands = categoryToBrandsMap[category];
    if (!allowedBrands || !allowedBrands.includes(brand)) {
      setBrand("all");
    }
  }, [brand, category, categoryToBrandsMap, hasCategoryBrandPairs]);

  const applyFilters = (nextSearch?: string) => {
    const params = new URLSearchParams();
    const resolvedSearch = (nextSearch ?? searchQuery).trim();

    if (resolvedSearch) {
      params.set("q", resolvedSearch);
    }

    if (category && category !== "all") {
      params.set("category", category);
    }

    if (brand && brand !== "all") {
      params.set("brand", brand);
    }

    if (defaultSort) {
      params.set("sort", defaultSort);
    }

    params.set("page", "1");

    const query = params.toString();
    const url = query ? `/catalog?${query}` : "/catalog";
    router.push(url);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters();
  };

  const getCategoryLabel = (cat: Category) => {
    if (localeKey === "fr") return cat.category_fr || cat.category_en || "";
    if (localeKey === "zh") return cat.category_zh || cat.category_en || "";
    return cat.category_en || "";
  };

  const getBrandLabel = (brandItem: Brand) => {
    if (localeKey === "fr") return brandItem.brand_fr || brandItem.brand_en || "";
    if (localeKey === "zh") return brandItem.brand_zh || brandItem.brand_en || "";
    return brandItem.brand_en || "";
  };

  const handleCategoryChange = (value: string) => {
    setCategory(value);
    if (!hasCategoryBrandPairs) return;
    if (value === "all" || brand === "all") return;
    const allowedBrands = categoryToBrandsMap[value];
    if (!allowedBrands || !allowedBrands.includes(brand)) {
      setBrand("all");
    }
  };

  const handleBrandChange = (value: string) => {
    setBrand(value);
    if (!hasCategoryBrandPairs) return;
    if (value === "all" || category === "all") return;
    const allowedCategories = brandToCategoriesMap[value];
    if (!allowedCategories || !allowedCategories.includes(category)) {
      setCategory("all");
    }
  };

  return (
    <Box sx={{ mb: 3 }}>
      {/* Mobile: filter drawer trigger */}
      <Box sx={{ display: { xs: "flex", md: "none" }, mb: 2 }}>
        <Button
          variant="outlined"
          onClick={() => setMobileFiltersOpen(true)}
          sx={{
            width: "100%",
            borderRadius: 999,
            textTransform: "none",
            fontWeight: 600,
          }}
        >
          {tFilters("filter_and_sort")}
        </Button>
      </Box>

      {/* Control bar - all filters in one row */}
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          gap: 2,
          alignItems: "center",
          flexWrap: "wrap",
          mb: 2,
        }}
      >
        {/* Category Filter */}
        <FormControl size="small" sx={{ minWidth: 180, flex: "1 1 auto" }}>
          <InputLabel>{tFilters("category")}</InputLabel>
          <Select
            value={category}
            label={tFilters("category")}
            onChange={(e) => handleCategoryChange(e.target.value)}
          >
            <MenuItem value="all">{tFilters("all_categories")}</MenuItem>
            {filteredCategories.map((cat) => (
              <MenuItem key={cat.category_en} value={cat.category_en || ""}>
                {getCategoryLabel(cat)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* Brand Filter */}
        <FormControl size="small" sx={{ minWidth: 180, flex: "1 1 auto" }}>
          <InputLabel>{tFilters("brand")}</InputLabel>
          <Select
            value={brand}
            label={tFilters("brand")}
            onChange={(e) => handleBrandChange(e.target.value)}
          >
            <MenuItem value="all">{tFilters("all_brands")}</MenuItem>
            {filteredBrands.map((b) => (
              <MenuItem key={b.brand_en} value={b.brand_en || ""}>
                {getBrandLabel(b)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* Apply Button */}
        <Button
          variant="contained"
          onClick={() => applyFilters()}
          size="small"
          sx={{ height: 40 }}
        >
          {tFilters("apply")}
        </Button>

        {/* Spacer to push actions to the right */}
        <Box sx={{ flex: "1 1 auto" }} />

        {/* Sort Dropdown */}
        <CatalogSort
          currentSort={defaultSort}
          q={searchQuery}
          category={category !== "all" ? category : ""}
          brand={brand !== "all" ? brand : ""}
        />

        {/* View Toggle */}
        <ViewToggle onChange={onViewModeChange} />
      </Box>

      {/* Search Bar - full width below */}
      <Box
        component="form"
        onSubmit={handleSearchSubmit}
        sx={{ display: { xs: "none", md: "flex" }, gap: 1 }}
      >
        <Autocomplete<ProductClient, false, false, true>
          freeSolo
          fullWidth
          options={searchOptions}
          loading={searchLoading}
          inputValue={searchQuery}
          onInputChange={(_, value) => setSearchQuery(value)}
          onChange={(_, value) => {
            if (!value) return;
            if (typeof value === "string") {
              setSearchQuery(value);
              applyFilters(value);
            } else {
              // Navigate directly to product page (hard navigation to bypass modal)
              const productSlug = constructProductSlug(
                value.item_number,
                value.desc_en || value.item_description || ""
              );
              window.location.assign(`/products/${productSlug}`);
            }
          }}
          getOptionLabel={(option) =>
            typeof option === "string"
              ? option
              : getProductAutocompleteLabel(option, locale)
          }
          renderOption={(props, option) => (
            <Box
              component="li"
              {...props}
              key={option.item_number}
              sx={{ 
                display: "flex !important", 
                flexDirection: "column !important", 
                gap: 0.25,
                alignItems: "flex-start !important",
                textAlign: "left !important",
                width: "100%"
              }}
            >
              <Box sx={{ fontWeight: 600, width: "100%" }}>{option.item_number}</Box>
              <Box sx={{ fontSize: "0.875rem", color: "text.secondary", width: "100%" }}>
                {getProductAutocompleteLabel(option, locale).replace(
                  `${option.item_number} — `,
                  ""
                )}
              </Box>
            </Box>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              placeholder={tSearch("placeholder")}
              variant="outlined"
              fullWidth
              size="small"
              inputProps={{
                ...params.inputProps,
                "aria-label": tSearch("aria_label"),
              }}
            />
          )}
        />
        <Button type="submit" variant="contained" size="small">
          {tSearch("submit")}
        </Button>
      </Box>

      <Drawer
        anchor="bottom"
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        PaperProps={{
          sx: {
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            pb: 3,
          },
        }}
      >
        <Box sx={{ px: 2, pt: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
            {tFilters("filter_and_sort")}
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Stack spacing={2}>
            <FormControl size="small" fullWidth>
              <InputLabel>{tFilters("category")}</InputLabel>
              <Select
                value={category}
                label={tFilters("category")}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                <MenuItem value="all">{tFilters("all_categories")}</MenuItem>
                {filteredCategories.map((cat) => (
                  <MenuItem key={cat.category_en} value={cat.category_en || ""}>
                    {getCategoryLabel(cat)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" fullWidth>
              <InputLabel>{tFilters("brand")}</InputLabel>
              <Select
                value={brand}
                label={tFilters("brand")}
                onChange={(e) => handleBrandChange(e.target.value)}
              >
                <MenuItem value="all">{tFilters("all_brands")}</MenuItem>
                {filteredBrands.map((b) => (
                  <MenuItem key={b.brand_en} value={b.brand_en || ""}>
                    {getBrandLabel(b)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <CatalogSort
              currentSort={defaultSort}
              q={searchQuery}
              category={category !== "all" ? category : ""}
              brand={brand !== "all" ? brand : ""}
            />

            <Stack direction="row" spacing={1} sx={{ pt: 1 }}>
              <Button
                variant="contained"
                onClick={() => {
                  applyFilters();
                  setMobileFiltersOpen(false);
                }}
                fullWidth
              >
                {tFilters("apply")}
              </Button>
              <Button
                variant="outlined"
                onClick={() => setMobileFiltersOpen(false)}
                fullWidth
              >
                {tFilters("close")}
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Drawer>
    </Box>
  );
}
