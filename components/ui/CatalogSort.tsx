"use client";

import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

type CatalogSortProps = {
  currentSort: "default" | "az" | "za";
  q?: string;
  category?: string;
  brand?: string;
};

export default function CatalogSort({
  currentSort,
  q,
  category,
  brand,
}: CatalogSortProps) {
  const router = useRouter();
  const sortValue = currentSort || "default";
  const t = useTranslations("catalog.sort");

  const handleChange = (value: string) => {
    const nextSort = value || "default";
    const params = new URLSearchParams();
    if (q?.trim()) params.set("q", q.trim());
    if (category && category !== "all") params.set("category", category);
    if (brand && brand !== "all") params.set("brand", brand);
    params.set("sort", nextSort);
    params.set("page", "1");
    const query = params.toString();
    router.push(`/catalog${query ? `?${query}` : ""}`);
  };

  return (
    <FormControl size="small" sx={{ minWidth: 240 }}>
      <InputLabel>{t("label")}</InputLabel>
      <Select
        value={sortValue}
        label={t("label")}
        onChange={(e) => handleChange(e.target.value)}
      >
        <MenuItem value="default">{t("default")}</MenuItem>
        <MenuItem value="az">{t("az")}</MenuItem>
        <MenuItem value="za">{t("za")}</MenuItem>
      </Select>
    </FormControl>
  );
}
