"use client";

import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Button from "@mui/material/Button";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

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

interface FilterChipsProps {
  category?: string;
  brand?: string;
  q?: string;
  sort?: string;
  categories?: Category[];
  brands?: Brand[];
}

export default function FilterChips({
  category,
  brand,
  q,
  sort,
  categories = [],
  brands = [],
}: FilterChipsProps) {
  const router = useRouter();
  const locale = useLocale();
  const tFilters = useTranslations("catalog.filters");
  const localeKey = locale.split("-")[0];

  const getCategoryLabel = (value: string) => {
    const match = categories.find((item) => item.category_en === value);
    if (!match) return value;
    if (localeKey === "fr") return match.category_fr || match.category_en || value;
    if (localeKey === "zh") return match.category_zh || match.category_en || value;
    return match.category_en || value;
  };

  const getBrandLabel = (value: string) => {
    const match = brands.find((item) => item.brand_en === value);
    if (!match) return value;
    if (localeKey === "fr") return match.brand_fr || match.brand_en || value;
    if (localeKey === "zh") return match.brand_zh || match.brand_en || value;
    return match.brand_en || value;
  };

  // Check if any filters are active
  const hasActiveFilters =
    (category && category !== "all") || (brand && brand !== "all");

  if (!hasActiveFilters) {
    return null;
  }

  const handleRemoveFilter = (filterType: "category" | "brand") => {
    const params = new URLSearchParams();
    if (q?.trim()) params.set("q", q.trim());
    if (sort) params.set("sort", sort);

    if (filterType === "category" && brand && brand !== "all") {
      params.set("brand", brand);
    }
    if (filterType === "brand" && category && category !== "all") {
      params.set("category", category);
    }

    params.set("page", "1");
    const query = params.toString();
    router.push(`/catalog${query ? `?${query}` : ""}`);
  };

  const handleClearAll = () => {
    const params = new URLSearchParams();
    if (q?.trim()) params.set("q", q.trim());
    if (sort) params.set("sort", sort);
    params.set("page", "1");
    const query = params.toString();
    router.push(`/catalog${query ? `?${query}` : ""}`);
  };

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        flexWrap: "wrap",
        mb: 2,
      }}
    >
      {category && category !== "all" && (
        <Chip
          label={tFilters("chip_category", { value: getCategoryLabel(category) })}
          onDelete={() => handleRemoveFilter("category")}
          size="small"
          variant="outlined"
        />
      )}
      {brand && brand !== "all" && (
        <Chip
          label={tFilters("chip_brand", { value: getBrandLabel(brand) })}
          onDelete={() => handleRemoveFilter("brand")}
          size="small"
          variant="outlined"
        />
      )}
      <Button
        onClick={handleClearAll}
        size="small"
        variant="text"
        sx={{ ml: 0.5, textTransform: "none" }}
      >
        {tFilters("clear_all")}
      </Button>
    </Box>
  );
}
