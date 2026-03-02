"use client";

import { useState, useEffect } from "react";
import Box from "@mui/material/Box";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import Button from "@mui/material/Button";
import { useTranslations } from "next-intl";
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

interface ProductFiltersProps {
  categories: Category[];
  brands: Brand[];
  defaultCategory?: string;
  defaultBrand?: string;
  defaultSearch?: string;
  defaultSort?: string;
}

export default function ProductFilters({
  categories,
  brands,
  defaultCategory = "",
  defaultBrand = "",
  defaultSearch = "",
  defaultSort = "inventory",
}: ProductFiltersProps) {
  const [category, setCategory] = useState(defaultCategory);
  const [brand, setBrand] = useState(defaultBrand);
  const router = useRouter();
  const t = useTranslations("catalog.filters");

  function applyFilters() {
    const params = new URLSearchParams();

    if (defaultSearch.trim()) {
      params.set('q', defaultSearch.trim());
    }

    if (category && category !== 'all') {
      params.set('category', category);
    }

    if (brand && brand !== 'all') {
      params.set('brand', brand);
    }

    if (defaultSort) {
      params.set('sort', defaultSort);
    }

    params.set('page', '1');

    const query = params.toString();
    const url = query ? `/catalog?${query}` : '/catalog';
    router.push(url);
  }

  function clearFilters() {
    setCategory('all');
    setBrand('all');
    const params = new URLSearchParams();
    if (defaultSearch.trim()) params.set('q', defaultSearch.trim());
    if (defaultSort) params.set('sort', defaultSort);
    params.set('page', '1');
    const query = params.toString() ? `?${params.toString()}` : "";
    router.push(`/catalog${query}`);
  }

  // Update local state when default props change
  useEffect(() => {
    setCategory(defaultCategory || 'all');
  }, [defaultCategory]);

  useEffect(() => {
    setBrand(defaultBrand || 'all');
  }, [defaultBrand]);

  return (
    <Box sx={{ display: "flex", gap: 2, mb: 2, flexWrap: "wrap", alignItems: "center" }}>
      <FormControl size="small" sx={{ minWidth: 200 }}>
        <InputLabel>{t("category")}</InputLabel>
        <Select
          value={category}
          label={t("category")}
          onChange={(e) => setCategory(e.target.value)}
        >
          <MenuItem value="all">{t("all_categories")}</MenuItem>
          {categories.map((cat) => (
            <MenuItem key={cat.category_en} value={cat.category_en || ""}>
              {cat.category_en}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl size="small" sx={{ minWidth: 200, marginRight: 1}}>
        <InputLabel>{t("brand")}</InputLabel>
        <Select
          value={brand}
          label={t("brand")}
          onChange={(e) => setBrand(e.target.value)}
        >
          <MenuItem value="all">{t("all_brands")}</MenuItem>
          {brands.map((b) => (
            <MenuItem key={b.brand_en} value={b.brand_en || ""}>
              {b.brand_en}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <Button variant="contained" onClick={applyFilters} size="small">
        {t("apply_filters", { defaultValue: "Apply Filters" })}
      </Button>

      <Button variant="outlined" onClick={clearFilters} size="small">
        {t("clear_filters")}
      </Button>
    </Box>
  );
}
