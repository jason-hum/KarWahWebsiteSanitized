"use client";

import { useState } from "react";
import {
  Box,
  Paper,
  InputBase,
  IconButton,
  Button,
  Stack,
} from "@mui/material";
import Autocomplete from "@mui/material/Autocomplete";
import {
  Search as SearchIcon,
  Close as CloseIcon,
} from "@mui/icons-material";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import {
  getProductAutocompleteLabel,
  useProductAutocomplete,
} from "@/components/ui/useProductAutocomplete";
import type { ProductClient } from "@/types/client-product";
import { constructProductSlug } from "@/lib/formatting/sanitizeUrl";

type CatalogMobileSearchProps = {
  defaultSearch?: string;
};

export default function CatalogMobileSearch({
  defaultSearch = "",
}: CatalogMobileSearchProps) {
  const t = useTranslations("catalog");
  const router = useRouter();
  const locale = useLocale();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState(defaultSearch);

  const { options: searchOptions } = useProductAutocomplete({
    query: searchValue,
    locale,
    limit: 6,
  });

  const submitSearch = (value: string) => {
    const q = value.trim();
    if (q) {
      router.push(`/catalog?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/catalog");
    }
    setSearchOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitSearch(searchValue);
  };

  if (!searchOpen) {
    return (
      <Box sx={{ display: { xs: "block", md: "none" }, mb: 2 }}>
        <Stack direction="row" spacing={1}>
          <Paper
            onClick={() => setSearchOpen(true)}
            sx={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              px: 2,
              py: 1.5,
              cursor: "pointer",
              borderRadius: 999,
              border: "1px solid",
              borderColor: "divider",
              "&:hover": {
                borderColor: "primary.main",
                bgcolor: "action.hover",
              },
            }}
            elevation={0}
          >
            <SearchIcon sx={{ color: "text.secondary", mr: 1 }} />
            <Box sx={{ color: "text.secondary", fontSize: "0.95rem" }}>
              {t("search_products")}
            </Box>
          </Paper>
          <Button
            component={Link}
            href="/promotions"
            variant="outlined"
            sx={{
              height: "auto",
              py: 1.35,
              px: 2,
              borderRadius: 999,
              fontSize: "0.95rem",
              fontWeight: 600,
              textTransform: "none",
            }}
          >
            {t("deals")}
          </Button>
        </Stack>
      </Box>
    );
  }

  return (
    <Box sx={{ display: { xs: "block", md: "none" }, mb: 2 }}>
      <Paper
        component="form"
        onSubmit={handleSubmit}
        sx={{
          display: "flex",
          alignItems: "center",
          px: 1,
          py: 0.5,
          borderRadius: 999,
          border: "2px solid",
          borderColor: "primary.main",
        }}
        elevation={0}
      >
        <IconButton type="submit" sx={{ p: 1 }}>
          <SearchIcon />
        </IconButton>
        <Autocomplete<ProductClient, false, false, true>
          freeSolo
          fullWidth
          options={searchOptions}
          inputValue={searchValue}
          onInputChange={(_, value) => setSearchValue(value)}
          onChange={(_, value) => {
            if (!value) return;
            if (typeof value === "string") {
              setSearchValue(value);
              submitSearch(value);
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
            <InputBase
              autoFocus
              fullWidth
              placeholder={t("search_products")}
              inputRef={params.InputProps.ref}
              inputProps={params.inputProps}
              sx={{ ml: 1, flex: 1 }}
            />
          )}
        />
        {searchValue && (
          <IconButton
            onClick={() => setSearchValue("")}
            sx={{ p: 1 }}
            size="small"
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        )}
        <IconButton
          onClick={() => {
            setSearchOpen(false);
            setSearchValue(defaultSearch);
          }}
          sx={{ p: 1 }}
        >
          <CloseIcon />
        </IconButton>
      </Paper>
    </Box>
  );
}
