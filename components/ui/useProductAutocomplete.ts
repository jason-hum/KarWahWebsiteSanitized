"use client";

import { useEffect, useState } from "react";
import type { ProductClient } from "@/types/client-product";

type UseProductAutocompleteOptions = {
  query: string;
  locale: string;
  limit?: number;
  includeOutOfStock?: boolean;
  minLength?: number;
  debounceMs?: number;
};

export function getProductAutocompleteLabel(product: ProductClient, locale: string) {
  const localeKey = locale.split("-")[0];
  const localized =
    localeKey === "fr"
      ? product.desc_fr
      : localeKey === "zh"
        ? product.desc_zh
        : product.desc_en;
  const description = (localized || product.item_description || "").trim();
  return description ? `${product.item_number} — ${description}` : product.item_number;
}

export function useProductAutocomplete({
  query,
  locale,
  limit = 8,
  includeOutOfStock = false,
  minLength = 2,
  debounceMs = 200,
}: UseProductAutocompleteOptions) {
  const [options, setOptions] = useState<ProductClient[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < minLength) {
      setOptions([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `/api/products/all?q=${encodeURIComponent(trimmed)}&locale=${locale}&limit=${limit}${
            includeOutOfStock ? "&includeOutOfStock=true" : ""
          }`,
          { signal: controller.signal }
        );
        if (!response.ok) {
          setOptions([]);
          setLoading(false);
          return;
        }

        const data = (await response.json()) as { items?: ProductClient[] };
        const items = Array.isArray(data.items) ? data.items : [];
        setOptions(items);
        setLoading(false);
      } catch {
        if (!controller.signal.aborted) {
          setOptions([]);
          setLoading(false);
        }
      }
    }, debounceMs);

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [query, locale, limit, includeOutOfStock, minLength, debounceMs]);

  return { options, loading };
}
