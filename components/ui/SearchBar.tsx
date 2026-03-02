// components/search-bar.tsx
"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

export type SearchBarProps = {
  defaultValue?: string;
  category?: string;
  brand?: string;
  sort?: string;
};

export default function SearchBar({
  defaultValue = "",
  category,
  brand,
  sort,
}: SearchBarProps) {
  const [q, setQ] = useState(defaultValue);
  const router = useRouter();
  const t = useTranslations("catalog.search");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (category && category !== "all") params.set("category", category);
    if (brand && brand !== "all") params.set("brand", brand);
    if (sort) params.set("sort", sort);
    // reset to first page on new search
    params.set("page", "1");
    const query = params.toString();
    router.push(`/catalog${query ? `?${query}` : ""}`);
  }

  return (
    <Box component="form" onSubmit={submit} sx={{ display: "flex", gap: 1 }}>
      <TextField
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t("placeholder")}
        variant="outlined"
        fullWidth
        size="small"
        inputProps={{ "aria-label": t("aria_label") }}
      />
      <Button type="submit" variant="contained" size="small">
        {t("submit")}
      </Button>
    </Box>
  );
}