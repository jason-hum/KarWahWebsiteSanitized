"use client";

import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import Autocomplete from "@mui/material/Autocomplete";
import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  FormControl,
  IconButton,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useSWRConfig } from "swr";

import { CART_SUMMARY_KEY } from "@/lib/cart/types";
import type { ProductClient } from "@/types/client-product";

type UnitSelection = "selling" | "alt";

type PurchaseOrderRow = {
  id: string;
  product?: ProductClient;
  itemNumberInput: string;
  descriptionInput: string;
  unitSelection: UnitSelection;
  qty: number;
};

type CartLineItem = {
  item_number: string;
  qty: number;
  unitSelection: UnitSelection;
};

type SubmitMode = "append" | "replace";

function generateRowId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `row-${Math.random().toString(36).slice(2)}`;
}

function createRow(): PurchaseOrderRow {
  return {
    id: generateRowId(),
    product: undefined,
    itemNumberInput: "",
    descriptionInput: "",
    unitSelection: "selling",
    qty: 1,
  };
}

function getLocalizedDescription(product: ProductClient, locale?: string) {
  const code = locale?.split("-")[0];
  const localized =
    code === "fr"
      ? product.desc_fr
      : code === "zh"
        ? product.desc_zh
        : product.desc_en;
  return (localized ?? product.item_description ?? "").trim();
}

function parsePrice(value?: string | null) {
  if (!value) return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function getRowUnitPrice(row: PurchaseOrderRow) {
  if (!row.product) return 0;
  if (row.unitSelection === "alt" && row.product.alt_selling_price) {
    return parsePrice(row.product.alt_selling_price);
  }
  return parsePrice(row.product.selling_price);
}

type ProductOption = {
  product: ProductClient;
  item_number: string;
  localizedDescription: string;
  searchTokens: string[];
};

type PurchaseOrdersFormClientProps = {
  products: ProductClient[];
};

const gridTemplateColumns = {
  xs: "repeat(2, minmax(0, 1fr))",
  sm: "2fr 2fr 1fr 1fr 1fr 1fr auto",
};

const mobileLabelSx = {
  display: { xs: "block", sm: "none" },
  fontWeight: 600,
  color: "text.secondary",
};

export default function PurchaseOrdersFormClient({ products }: PurchaseOrdersFormClientProps) {
  const locale = useLocale();
  const t = useTranslations("client");
  const tErrors = useTranslations("errors");
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const [rows, setRows] = useState<PurchaseOrderRow[]>(() => [createRow()]);
  const [asyncOptions, setAsyncOptions] = useState<ProductOption[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat(locale ?? "en-CA", {
        style: "currency",
        currency: "CAD",
      }),
    [locale]
  );

  const buildOption = useCallback(
    (product: ProductClient): ProductOption => {
      const localizedDescription = getLocalizedDescription(product, locale);
      const searchTokens = [
        product.item_number,
        localizedDescription,
        product.item_description,
        product.desc_en,
        product.desc_fr,
        product.desc_zh,
      ]
        .flatMap((token) =>
          token
            ? token
                .toLowerCase()
                .split(/\s+/)
                .map((word) => word.replace(/[^a-z0-9]+/gi, ""))
            : []
        )
        .filter(Boolean);

      searchTokens.push(product.item_number.toLowerCase());

      return {
        product,
        item_number: product.item_number,
        localizedDescription,
        searchTokens,
      };
    },
    [locale]
  );

  const productOptions = useMemo<ProductOption[]>(() => {
    return products.map(buildOption);
  }, [products, buildOption]);

  const mergedOptions = useMemo(() => {
    const map = new Map<string, ProductOption>();
    [...asyncOptions, ...productOptions].forEach((option) => {
      map.set(option.product.item_number, option);
    });
    return Array.from(map.values());
  }, [asyncOptions, productOptions]);

  const productOptionMap = useMemo(() => {
    const map = new Map<string, ProductOption>();
    mergedOptions.forEach((option) => map.set(option.product.item_number, option));
    return map;
  }, [mergedOptions]);

  const itemNumberLookup = useMemo(() => {
    const lookup = new Map<string, ProductOption>();
    mergedOptions.forEach((option) => {
      lookup.set(option.item_number.toLowerCase(), option);
    });
    return lookup;
  }, [mergedOptions]);

  const descriptionLookup = useMemo(() => {
    const lookup = new Map<string, ProductOption>();
    mergedOptions.forEach((option) => {
      const desc = (option.localizedDescription ?? "").trim().toLowerCase();
      if (!desc) return;
      lookup.set(desc, option);
    });
    return lookup;
  }, [mergedOptions]);

  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (trimmed.length < 2) {
      setAsyncOptions([]);
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/products/all?q=${encodeURIComponent(trimmed)}&locale=${
            locale?.split("-")[0] ?? "en"
          }&limit=20`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          setAsyncOptions([]);
          return;
        }

        const data = await response.json().catch(() => null);
        if (!data?.items) {
          setAsyncOptions([]);
          return;
        }

        setAsyncOptions(
          data.items
            .filter((item: ProductClient) => Boolean(item?.item_number))
            .map((item: ProductClient) => buildOption(item))
        );
      } catch {
        setAsyncOptions([]);
      }
    }, 220);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [searchTerm, locale, buildOption]);

  const filterProductOptions = useCallback(
    (options: ProductOption[], inputValue: string) => {
      if (!inputValue.trim()) return options.slice(0, 8);
      const normalized = inputValue.toLowerCase();
      return options
        .filter((option) =>
          option.searchTokens.some((token) => token.includes(normalized))
        )
        .slice(0, 8);
    },
    []
  );

  const estimatedTotal = useMemo(
    () => rows.reduce((sum, row) => sum + getRowUnitPrice(row) * (row.qty || 0), 0),
    [rows]
  );

  const readErrorMessage = useCallback(
    async (response: Response) => {
      const fallback = tErrors("general");
      const payload = await response.json().catch(() => null);
      return payload?.error ?? response.statusText ?? fallback;
    },
    [tErrors]
  );

  const getLineItems = useCallback(() => {
    const aggregated = new Map<string, CartLineItem>();
    rows.forEach((row) => {
      if (!row.product) return;
      const rawQty = Number(row.qty ?? 0);
      const normalizedQty = Number.isFinite(rawQty) ? rawQty : 0;
      const roundedQty = Math.round(Math.max(0, normalizedQty));
      if (roundedQty <= 0) return;

      const key = `${row.product.item_number}:${row.unitSelection}`;
      const existing = aggregated.get(key);
      if (existing) {
        aggregated.set(key, {
          ...existing,
          qty: existing.qty + roundedQty,
        });
        return;
      }

      aggregated.set(key, {
        item_number: row.product.item_number,
        qty: roundedQty,
        unitSelection: row.unitSelection,
      });
    });

    return Array.from(aggregated.values());
  }, [rows]);

  const getValidationError = useCallback(() => {
    for (const row of rows) {
      const rawQty = Number(row.qty ?? 0);
      const normalizedQty = Number.isFinite(rawQty) ? rawQty : 0;
      const roundedQty = Math.round(Math.max(0, normalizedQty));
      const hasInput =
        Boolean(row.itemNumberInput.trim()) ||
        Boolean(row.descriptionInput.trim()) ||
        roundedQty > 0;
      if (!hasInput) continue;
      if (!row.product || roundedQty <= 0) {
        return t("purchaseOrders.actions.incomplete");
      }
    }
    return null;
  }, [rows, t]);

  const clearExistingCart = useCallback(async () => {
    const response = await fetch("/api/cart", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(await readErrorMessage(response));
    }

    const payload = (await response.json().catch(() => null)) ?? {};
    const existingItems: Array<{ id?: string }> = payload?.items ?? [];
    for (const item of existingItems) {
      if (!item?.id) continue;
      const deleteResponse = await fetch("/api/cart", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id }),
      });
      if (!deleteResponse.ok) {
        throw new Error(await readErrorMessage(deleteResponse));
      }
    }
  }, [readErrorMessage]);

  const postLineItems = useCallback(
    async (items: CartLineItem[]) => {
      for (const item of items) {
        const response = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item),
        });
        if (!response.ok) {
          throw new Error(await readErrorMessage(response));
        }
      }
    },
    [readErrorMessage]
  );

  const handleSubmit = useCallback(
    async (mode: SubmitMode) => {
      const validationError = getValidationError();
      if (validationError) {
        setSubmitError(validationError);
        return;
      }

      const items = getLineItems();
      if (!items.length) {
        setSubmitError(t("purchaseOrders.actions.empty"));
        return;
      }

      setIsSubmitting(true);
      setSubmitError(null);

      try {
        if (mode === "replace") {
          await clearExistingCart();
        }

        await postLineItems(items);
        await mutate(CART_SUMMARY_KEY);
        await router.push("/checkout");
      } catch (err) {
        setSubmitError(err instanceof Error ? err.message : tErrors("general"));
      } finally {
        setIsSubmitting(false);
      }
    },
    [clearExistingCart, getLineItems, getValidationError, mutate, postLineItems, router, t, tErrors]
  );

  const updateRow = (id: string, updater: (row: PurchaseOrderRow) => PurchaseOrderRow) => {
    setRows((prev) => prev.map((row) => (row.id === id ? updater(row) : row)));
  };

  const handleAddRow = () => {
    setRows((prev) => [...prev, createRow()]);
  };

  const handleRemoveRow = (id: string) => {
    setRows((prev) => prev.filter((row) => row.id !== id));
  };

  const handleItemNumberChange = (id: string, value: string) => {
    const trimmed = value.trim();
    const normalized = trimmed.toLowerCase();
    const match = trimmed ? itemNumberLookup.get(normalized) : undefined;
    updateRow(id, (row) => {
      if (!trimmed) {
        return {
          ...row,
          product: undefined,
          itemNumberInput: value,
          descriptionInput: "",
        };
      }
      if (match) {
        const matched = match.product;
        const localizedDesc = getLocalizedDescription(matched, locale);
        const hasAlt = Boolean(matched.alt_selling_unit);
        const nextUnit: UnitSelection =
          row.unitSelection === "alt" && hasAlt ? "alt" : "selling";

        return {
          ...row,
          product: matched,
          itemNumberInput: matched.item_number,
          descriptionInput: localizedDesc,
          unitSelection: hasAlt ? nextUnit : "selling",
        };
      }
      return { ...row, itemNumberInput: value };
    });
  };

  const handleDescriptionChange = (id: string, value: string) => {
    const trimmed = value.trim();
    const normalized = trimmed.toLowerCase();
    const match = trimmed ? descriptionLookup.get(normalized) : undefined;
    updateRow(id, (row) => {
      if (!trimmed) {
        return { ...row, product: undefined, descriptionInput: value, itemNumberInput: "" };
      }
      if (match) {
        const matched = match.product;
        const hasAlt = Boolean(matched.alt_selling_unit);
        const nextUnit: UnitSelection =
          row.unitSelection === "alt" && hasAlt ? "alt" : "selling";

        return {
          ...row,
          product: matched,
          descriptionInput: getLocalizedDescription(matched, locale),
          itemNumberInput: matched.item_number,
          unitSelection: hasAlt ? nextUnit : "selling",
        };
      }
      return { ...row, descriptionInput: value };
    });
  };

  const handleUnitChange = (id: string, value: UnitSelection) => {
    updateRow(id, (row) => ({
      ...row,
      unitSelection: value,
    }));
  };

  const handleQtyChange = (id: string, value: number) => {
    const normalized = Math.max(0, Number.isFinite(value) ? value : 0);
    updateRow(id, (row) => ({
      ...row,
      qty: normalized,
    }));
  };

  return (
    <>
      <Card variant="outlined">
        <CardContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <Box
            sx={{
              display: { xs: "none", sm: "grid" },
              gridTemplateColumns,
              gap: 1,
              pb: 1,
              borderBottom: 1,
              borderColor: "divider",
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              {t("purchaseOrders.item_number")}
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              {t("purchaseOrders.description")}
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              {t("purchaseOrders.unit_size")}
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              {t("purchaseOrders.estimated_unit_price")}
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              {t("purchaseOrders.quantity")}
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              {t("purchaseOrders.row_price")}
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 600 }} />
          </Box>

          <Stack spacing={1}>
            {rows.map((row) => {
              const unitPrice = getRowUnitPrice(row);
              const rowTotal = unitPrice * (row.qty || 0);
              const hasAltUnit = Boolean(row.product?.alt_selling_unit);

              return (
                <Box
                  key={row.id}
                  sx={{
                    display: "grid",
                    gridTemplateColumns,
                    gap: 1,
                    alignItems: "center",
                    p: { xs: 1, sm: 0 },
                    border: { xs: 1, sm: 0 },
                    borderColor: { xs: "divider" },
                    borderRadius: { xs: 2 },
                  }}
                >
                  <Box sx={{ gridColumn: { xs: "1 / -1", sm: "auto" } }}>
                    <Typography variant="caption" sx={mobileLabelSx}>
                      {t("purchaseOrders.item_number")}
                    </Typography>
                    <Autocomplete
                      freeSolo
                      disableClearable={false}
                      options={mergedOptions}
                      value={
                        row.product
                          ? productOptionMap.get(row.product.item_number) ?? null
                          : null
                      }
                      inputValue={row.itemNumberInput}
                      onInputChange={(event, newInput, reason) => {
                        if (reason === "input" || reason === "clear") {
                          handleItemNumberChange(row.id, newInput);
                          setSearchTerm(newInput);
                        }
                      }}
                      onChange={(event, option) => {
                        if (option && typeof option !== "string") {
                          handleItemNumberChange(row.id, option.item_number);
                        }
                      }}
                      filterOptions={(options, state) =>
                        filterProductOptions(options, state.inputValue)
                      }
                      getOptionLabel={(option) =>
                        typeof option === "string"
                          ? option
                          : `${option.item_number} — ${
                              option.localizedDescription || option.item_number
                            }`
                      }
                      renderOption={(props, option) => (
                        <li {...props}>
                          {option.item_number} — {option.localizedDescription}
                        </li>
                      )}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          placeholder={t("purchaseOrders.item_number")}
                          inputProps={{
                            ...params.inputProps,
                            "aria-label": t("purchaseOrders.item_number"),
                          }}
                        />
                      )}
                      fullWidth
                      openOnFocus
                    />
                  </Box>

                  <Box sx={{ gridColumn: { xs: "1 / -1", sm: "auto" } }}>
                    <Typography variant="caption" sx={mobileLabelSx}>
                      {t("purchaseOrders.description")}
                    </Typography>
                    <Autocomplete
                      freeSolo
                      disableClearable={false}
                      options={mergedOptions}
                      value={
                        row.product
                          ? productOptionMap.get(row.product.item_number) ?? null
                          : null
                      }
                      inputValue={row.descriptionInput}
                      onInputChange={(event, newInput, reason) => {
                        if (reason === "input" || reason === "clear") {
                          handleDescriptionChange(row.id, newInput);
                          setSearchTerm(newInput);
                        }
                      }}
                      onChange={(event, option) => {
                        if (option && typeof option !== "string") {
                          handleDescriptionChange(row.id, option.localizedDescription);
                        }
                      }}
                      filterOptions={(options, state) =>
                        filterProductOptions(options, state.inputValue)
                      }
                      getOptionLabel={(option) =>
                        typeof option === "string"
                          ? option
                          : option.localizedDescription || ""
                      }
                      renderOption={(props, option) => (
                        <li {...props}>
                          {option.localizedDescription || option.item_number}
                        </li>
                      )}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          placeholder={t("purchaseOrders.description")}
                          inputProps={{
                            ...params.inputProps,
                            "aria-label": t("purchaseOrders.description"),
                          }}
                        />
                      )}
                      fullWidth
                      openOnFocus
                    />
                  </Box>

                  {hasAltUnit ? (
                    <Box sx={{ gridColumn: { xs: "1 / 2", sm: "auto" } }}>
                      <Typography variant="caption" sx={mobileLabelSx}>
                        {t("purchaseOrders.unit_size")}
                      </Typography>
                      <FormControl size="small" fullWidth>
                        <Select
                          value={row.unitSelection}
                          onChange={(event) =>
                            handleUnitChange(row.id, event.target.value as UnitSelection)
                          }
                          displayEmpty
                          fullWidth
                        >
                          <MenuItem value="selling">
                            {row.product?.selling_unit || t("purchaseOrders.unit_size")}
                          </MenuItem>
                          <MenuItem value="alt">
                            {row.product?.alt_selling_unit || t("purchaseOrders.unit_size")}
                          </MenuItem>
                        </Select>
                      </FormControl>
                    </Box>
                  ) : (
                    <Box sx={{ gridColumn: { xs: "1 / 2", sm: "auto" } }}>
                      <Typography variant="caption" sx={mobileLabelSx}>
                        {t("purchaseOrders.unit_size")}
                      </Typography>
                      <Typography
                        variant="body2"
                        color={row.product ? "text.primary" : "text.secondary"}
                      >
                        {row.product?.selling_unit || "—"}
                      </Typography>
                    </Box>
                  )}

                  <Box
                    sx={{
                      gridColumn: { xs: "2 / 3", sm: "auto" },
                      justifySelf: { xs: "stretch", sm: "flex-end" },
                      textAlign: "right",
                    }}
                  >
                    <Typography variant="caption" sx={mobileLabelSx}>
                      {t("purchaseOrders.estimated_unit_price")}
                    </Typography>
                    <Typography variant="body2" color="text.primary">
                      {currencyFormatter.format(unitPrice)}
                    </Typography>
                  </Box>

                  <Box sx={{ gridColumn: { xs: "1 / 2", sm: "auto" } }}>
                    <Typography variant="caption" sx={mobileLabelSx}>
                      {t("purchaseOrders.quantity")}
                    </Typography>
                    <TextField
                      size="small"
                      type="number"
                      inputProps={{ min: 0 }}
                      value={row.qty}
                      onChange={(event) => handleQtyChange(row.id, Number(event.target.value))}
                      variant="outlined"
                      fullWidth
                    />
                  </Box>

                  <Box
                    sx={{
                      gridColumn: { xs: "2 / 3", sm: "auto" },
                      justifySelf: { xs: "stretch", sm: "flex-end" },
                      textAlign: "right",
                    }}
                  >
                    <Typography variant="caption" sx={mobileLabelSx}>
                      {t("purchaseOrders.row_price")}
                    </Typography>
                    <Typography variant="body2" color="text.primary">
                      {currencyFormatter.format(rowTotal)}
                    </Typography>
                  </Box>

                  <IconButton
                    size="small"
                    onClick={() => handleRemoveRow(row.id)}
                    disabled={rows.length === 1}
                    aria-label="Remove row"
                    sx={{
                      gridColumn: { xs: "1 / -1", sm: "auto" },
                      justifySelf: { xs: "flex-end", sm: "auto" },
                    }}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Box>
              );
            })}
          </Stack>

          <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<AddCircleOutlineIcon />}
              onClick={handleAddRow}
            >
              {t("purchaseOrders.add_item")}
            </Button>
          </Box>

          <Divider />

          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {t("purchaseOrders.estimated_total")}
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {currencyFormatter.format(estimatedTotal)}
            </Typography>
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 400 }}>
            {t("purchaseOrders.estimated_note")}
          </Typography>
          {submitError && (
            <Typography color="error" variant="body2" sx={{ mt: 1 }}>
              {submitError}
            </Typography>
          )}
          <Stack
            direction="row"
            spacing={1}
            sx={{ justifyContent: "flex-end", flexWrap: "wrap", mt: 1 }}
          >
            <Button
              variant="outlined"
              disabled={isSubmitting}
              onClick={() => void handleSubmit("append")}
            >
              {t("purchaseOrders.actions.add_checkout")}
            </Button>
            <Button
              variant="contained"
              disabled={isSubmitting}
              onClick={() => void handleSubmit("replace")}
            >
              {t("purchaseOrders.actions.replace_checkout")}
            </Button>
          </Stack>
        </CardContent>
      </Card>

    </>
  );
}
