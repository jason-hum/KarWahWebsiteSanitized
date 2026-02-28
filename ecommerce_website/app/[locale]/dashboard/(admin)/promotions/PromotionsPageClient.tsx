"use client";

import { useState, useEffect, useTransition, useMemo } from "react";
import { createPromo, deletePromo, terminatePromo, updatePromo } from "./actions";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  Grid,
  TextField,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Tabs,
  Tab,
  Paper,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  alpha,
  Autocomplete,
} from "@mui/material";
import {
  ExpandMore,
  Add,
  Edit,
  Delete,
  ContentCopy,
  Info,
  CheckCircle,
  Cancel,
  Close,
} from "@mui/icons-material";
import { useTranslations } from "next-intl";
import { useRouter, useSearchParams } from "next/navigation";
import { promoToDTO } from "@/lib/dto";

function toDateInput(value?: string | null) {
  return value ? value.slice(0, 16) : "";
}

type PromoDTO = ReturnType<typeof promoToDTO>;

type ProductOption = {
  item_number: string;
  label: string;
};

type FixedPriceProduct = {
  item_number: string;
  label: string;
  price: string;
};

// Global product cache for the session
let productsCache: ProductOption[] | null = null;
let productsCachePromise: Promise<ProductOption[]> | null = null;

// Load all products once and cache them
async function loadAllProducts(locale: string): Promise<ProductOption[]> {
  // Return cached data if available
  if (productsCache) {
    return productsCache;
  }

  // Return existing promise if already loading
  if (productsCachePromise) {
    return productsCachePromise;
  }

  // Start loading
  productsCachePromise = (async () => {
    try {
      const res = await fetch(`/api/products/all?q=&locale=${locale}&includeOutOfStock=true`);
      if (!res.ok) {
        throw new Error("Failed to load products");
      }

      const data = (await res.json()) as { items: Array<Record<string, unknown>> };
      const items = Array.isArray(data.items) ? data.items : [];
      
      const productOptions = items.map((item) => {
        const record = item as {
          item_number: string;
          item_description?: string | null;
          desc_en?: string | null;
          desc_fr?: string | null;
          desc_zh?: string | null;
        };
        const localized =
          locale === "fr"
            ? record.desc_fr
            : locale === "zh"
              ? record.desc_zh
              : record.desc_en;
        const label = `${record.item_number} — ${localized || record.item_description || record.item_number}`;
        return { item_number: record.item_number, label };
      });

      productsCache = productOptions;
      productsCachePromise = null;
      return productOptions;
    } catch (error) {
      console.error("Failed to load products:", error);
      productsCachePromise = null;
      return [];
    }
  })();

  return productsCachePromise;
}

// Fast client-side filter
function filterProducts(products: ProductOption[], query: string): ProductOption[] {
  if (!query.trim()) {
    return products.slice(0, 20); // Show first 20 when empty
  }

  const lowerQuery = query.toLowerCase();
  const filtered = products.filter((product) => 
    product.item_number.toLowerCase().includes(lowerQuery) ||
    product.label.toLowerCase().includes(lowerQuery)
  );

  return filtered.slice(0, 50); // Limit to 50 results
}

// Product Autocomplete Component with client-side caching
function ProductAutocomplete({
  locale,
  value,
  onChange,
  label,
  placeholder,
  size = "small",
}: {
  locale: string;
  value: ProductOption | null;
  onChange: (product: ProductOption | null) => void;
  label: string;
  placeholder?: string;
  size?: "small" | "medium";
}) {
  const [inputValue, setInputValue] = useState("");
  const [allProducts, setAllProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);

  // Load all products once on mount
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    
    loadAllProducts(locale).then((products) => {
      if (mounted) {
        setAllProducts(products);
        setLoading(false);
        setInitialLoad(false);
      }
    });

    return () => {
      mounted = false;
    };
  }, [locale]);

  // Filter products client-side
  const filteredOptions = useMemo(() => {
    return filterProducts(allProducts, inputValue);
  }, [allProducts, inputValue]);

  return (
    <Autocomplete
      value={value}
      onChange={(_, newValue) => onChange(newValue)}
      inputValue={inputValue}
      onInputChange={(_, newInputValue) => setInputValue(newInputValue)}
      options={filteredOptions}
      getOptionLabel={(option) => option.label}
      isOptionEqualToValue={(option, value) => option.item_number === value.item_number}
      loading={initialLoad && loading}
      size={size}
      noOptionsText={inputValue ? "No products found" : "Start typing to search"}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={placeholder}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {initialLoad && loading ? <CircularProgress color="inherit" size={20} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
}

// Fixed Price Product Row Component
function FixedPriceProductRow({
  product,
  locale,
  onUpdate,
  onRemove,
}: {
  product: FixedPriceProduct;
  locale: string;
  onUpdate: (product: FixedPriceProduct) => void;
  onRemove: () => void;
}) {
  const handleProductChange = (newProduct: ProductOption | null) => {
    if (newProduct) {
      onUpdate({ ...newProduct, price: product.price });
    }
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({ ...product, price: e.target.value });
  };

  return (
    <Grid container spacing={2} alignItems="flex-start">
      <Grid size={{ xs: 12, sm: 7 }}>
        <ProductAutocomplete
          locale={locale}
          value={product.item_number ? { item_number: product.item_number, label: product.label } : null}
          onChange={handleProductChange}
          label="Product"
          placeholder="Search by item number or description"
        />
      </Grid>
      <Grid size={{ xs: 9, sm: 4 }}>
        <TextField
          label="Fixed Price"
          type="number"
          value={product.price}
          onChange={handlePriceChange}
          size="small"
          fullWidth
          required
          inputProps={{ step: "0.01", min: "0" }}
          helperText="Price in dollars"
        />
      </Grid>
      <Grid size={{ xs: 3, sm: 1 }} sx={{ display: "flex", justifyContent: "center", pt: 1 }}>
        <IconButton onClick={onRemove} color="error" size="small">
          <Delete />
        </IconButton>
      </Grid>
    </Grid>
  );
}

interface PromoFormProps {
  promo?: PromoDTO;
  locale: string;
  onSuccess?: () => void;
  action: typeof createPromo | typeof updatePromo;
  submitLabel: string;
}

function PromoForm({ promo, locale, action, submitLabel }: PromoFormProps) {
  const t = useTranslations("admin.promotions");
  const [isPending, startTransition] = useTransition();
  const [selectedType, setSelectedType] = useState<string>(promo?.type ?? "PERCENT_OFF");
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Parse initial product data
  const parseInitialProducts = () => {
    if (!promo?.productIds || promo.productIds.length === 0) {
      return { fixedPriceProducts: [], regularProducts: [] };
    }

    if (promo.type === "FIXED_PRICE") {
      // For FIXED_PRICE, productIds are in format "itemNumber:price"
      const fixedPriceProducts = promo.productIds.map((id, index) => {
        const [item_number, priceStr] = id.split(":");
        const price = priceStr || "0.00";
        return {
          item_number,
          label: `${item_number}`,
          price,
        };
      });
      return { fixedPriceProducts, regularProducts: [] };
    } else {
      // For other types, productIds are just item numbers
      const regularProducts = promo.productIds.map((item_number) => ({
        item_number,
        label: `${item_number}`,
      }));
      return { fixedPriceProducts: [], regularProducts };
    }
  };

  const initialProducts = parseInitialProducts();
  const [fixedPriceProducts, setFixedPriceProducts] = useState<FixedPriceProduct[]>(
    initialProducts.fixedPriceProducts
  );
  const [regularProducts, setRegularProducts] = useState<ProductOption[]>(
    initialProducts.regularProducts
  );
  const [productSearchInput, setProductSearchInput] = useState("");

  // Reset product selections when type changes
  useEffect(() => {
    if (selectedType === "FIXED_PRICE") {
      setRegularProducts([]);
      if (fixedPriceProducts.length === 0) {
        setFixedPriceProducts([{ item_number: "", label: "", price: "" }]);
      }
    } else {
      setFixedPriceProducts([]);
    }
  }, [selectedType]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleAddFixedPriceProduct = () => {
    setFixedPriceProducts([
      ...fixedPriceProducts,
      { item_number: "", label: "", price: "" },
    ]);
  };

  const handleUpdateFixedPriceProduct = (index: number, product: FixedPriceProduct) => {
    const updated = [...fixedPriceProducts];
    updated[index] = product;
    setFixedPriceProducts(updated);
  };

  const handleRemoveFixedPriceProduct = (index: number) => {
    setFixedPriceProducts(fixedPriceProducts.filter((_, i) => i !== index));
  };

  const handleAddRegularProduct = (product: ProductOption | null) => {
    if (product && !regularProducts.some((p) => p.item_number === product.item_number)) {
      setRegularProducts([...regularProducts, product]);
      setProductSearchInput("");
    }
  };

  const handleRemoveRegularProduct = (item_number: string) => {
    setRegularProducts(regularProducts.filter((p) => p.item_number !== item_number));
  };

  const validateForm = (formData: FormData): Record<string, string> => {
    const errors: Record<string, string> = {};
    
    const code = String(formData.get("code") ?? promo?.code ?? "").trim();
    const value = Number(formData.get("value") ?? 0);
    
    // Code validation
    if (!code) {
      errors.code = "Promo code is required";
    } else if (code.length < 3) {
      errors.code = "Promo code must be at least 3 characters";
    } else if (!/^[A-Z0-9_-]+$/i.test(code)) {
      errors.code = "Promo code can only contain letters, numbers, hyphens, and underscores";
    }
    
    // Value validation
    if (selectedType !== "FIXED_PRICE") {
      if (!value || value <= 0) {
        errors.value = "Value must be greater than 0";
      }
      if (selectedType === "PERCENT_OFF" && value > 100) {
        errors.value = "Percentage cannot exceed 100%";
      }
    }
    
    // Product validation for FIXED_PRICE
    if (selectedType === "FIXED_PRICE") {
      const validProducts = fixedPriceProducts.filter((p) => p.item_number && p.price);
      if (validProducts.length === 0) {
        errors.products = "Fixed price promotions require at least one product with a price";
      }
      
      // Check each product has a valid price
      fixedPriceProducts.forEach((p, index) => {
        if (p.item_number && (!p.price || Number(p.price) <= 0)) {
          errors[`product_${index}`] = "Price must be greater than 0";
        }
      });
    }
    
    return errors;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    // Serialize product data based on type
    if (selectedType === "FIXED_PRICE") {
      const productIdsString = fixedPriceProducts
        .filter((p) => p.item_number && p.price)
        .map((p) => `${p.item_number}:${p.price}`)
        .join(", ");
      formData.set("productIds", productIdsString);
    } else {
      const productIdsString = regularProducts
        .map((p) => p.item_number)
        .join(", ");
      formData.set("productIds", productIdsString);
    }

    // Validate form
    const errors = validateForm(formData);
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      // Scroll to first error
      const firstErrorElement = document.querySelector('[data-error="true"]');
      firstErrorElement?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setValidationErrors({});
    startTransition(() => {
      action(formData);
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <input type="hidden" name="locale" value={locale} />
      {promo && <input type="hidden" name="id" value={promo.id} />}
      
      <Stack spacing={3}>
        {/* Basic Info Section */}
        <Box>
          <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 2, display: "flex", alignItems: "center", gap: 1 }}>
            Basic Information
          </Typography>
          <Stack spacing={2}>
            <TextField
              name="code"
              label={t("code")}
              required
              size="small"
              defaultValue={promo?.code}
              disabled={!!promo}
              error={!!validationErrors.code}
              helperText={validationErrors.code || (promo ? "Code cannot be changed after creation" : "Unique promo code (e.g., SPRING2024)")}
              data-error={!!validationErrors.code}
              InputProps={{
                endAdornment: promo && (
                  <Tooltip title="Copy code">
                    <IconButton size="small" onClick={() => navigator.clipboard.writeText(promo.code)}>
                      <ContentCopy fontSize="small" />
                    </IconButton>
                  </Tooltip>
                ),
              }}
            />
            
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  name="type"
                  label={t("type")}
                  select
                  size="small"
                  fullWidth
                  defaultValue={promo?.type ?? "PERCENT_OFF"}
                  onChange={(e) => setSelectedType(e.target.value)}
                >
                  <MenuItem value="PERCENT_OFF">{t("type_percent")}</MenuItem>
                  <MenuItem value="FIXED_OFF">{t("type_fixed")}</MenuItem>
                  <MenuItem value="FIXED_PRICE">{t("type_fixed_price")}</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  name="value"
                  label={t("value")}
                  type="number"
                  required={selectedType !== "FIXED_PRICE"}
                  size="small"
                  fullWidth
                  defaultValue={promo?.value}
                  disabled={selectedType === "FIXED_PRICE"}
                  error={!!validationErrors.value}
                  data-error={!!validationErrors.value}
                  helperText={
                    validationErrors.value ||
                    (selectedType === "PERCENT_OFF"
                      ? "e.g., 10 for 10% off"
                      : selectedType === "FIXED_OFF"
                      ? "e.g., 500 for $5.00 off"
                      : "Set per-product prices below")
                  }
                />
              </Grid>
            </Grid>
          </Stack>
        </Box>

        <Divider />

        {/* Product Targeting Section */}
        <Box>
          <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1, display: "flex", alignItems: "center", gap: 1 }}>
            Product Targeting
            <Tooltip title="Leave empty for order-wide promo. Add products for product-specific promo.">
              <Info fontSize="small" color="action" />
            </Tooltip>
          </Typography>
          
          <Alert severity="info" sx={{ mb: 2 }}>
            {selectedType === "FIXED_PRICE" 
              ? "Add products and set individual fixed prices for each. Promo code must be applied to receive the fixed price."
              : "Leave empty for order-wide promo, or add specific products to restrict this promotion."}
          </Alert>

          {validationErrors.products && (
            <Alert severity="error" sx={{ mb: 2 }} data-error="true">
              {validationErrors.products}
            </Alert>
          )}

          {/* Hidden input for form submission */}
          <input type="hidden" name="productIds" value="" />

          {selectedType === "FIXED_PRICE" ? (
            // Fixed Price Product Selection
            <Stack spacing={2}>
              {fixedPriceProducts.map((product, index) => (
                <FixedPriceProductRow
                  key={index}
                  product={product}
                  locale={locale}
                  onUpdate={(updated) => handleUpdateFixedPriceProduct(index, updated)}
                  onRemove={() => handleRemoveFixedPriceProduct(index)}
                />
              ))}
              <Button
                startIcon={<Add />}
                onClick={handleAddFixedPriceProduct}
                variant="outlined"
                size="small"
                sx={{ alignSelf: "flex-start" }}
              >
                Add Product
              </Button>
            </Stack>
          ) : (
            // Regular Product Selection (Multi-select with chips)
            <Box>
              <ProductAutocomplete
                locale={locale}
                value={null}
                onChange={handleAddRegularProduct}
                label="Add Products"
                placeholder="Search by item number or description"
              />
              
              {regularProducts.length > 0 && (
                <Box sx={{ mt: 2, display: "flex", flexWrap: "wrap", gap: 1 }}>
                  {regularProducts.map((product) => (
                    <Chip
                      key={product.item_number}
                      label={product.label}
                      onDelete={() => handleRemoveRegularProduct(product.item_number)}
                      deleteIcon={<Close />}
                      variant="outlined"
                      color="primary"
                    />
                  ))}
                </Box>
              )}
              
              {regularProducts.length === 0 && (
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
                  No products selected. This will be an order-wide promotion.
                </Typography>
              )}
            </Box>
          )}
        </Box>

        <Divider />

        {/* Date & Time Section */}
        <Box>
          <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 2 }}>
            Schedule
          </Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                name="startsAt"
                label={t("starts_at")}
                type="datetime-local"
                size="small"
                fullWidth
                defaultValue={toDateInput(promo?.startsAt)}
                InputLabelProps={{ shrink: true }}
                helperText="Leave empty to start immediately"
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                name="endsAt"
                label={t("ends_at")}
                type="datetime-local"
                size="small"
                fullWidth
                defaultValue={toDateInput(promo?.endsAt)}
                InputLabelProps={{ shrink: true }}
                helperText="Leave empty for no expiration"
              />
            </Grid>
          </Grid>
        </Box>

        <Divider />

        {/* Restrictions Section */}
        <Box>
          <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 2 }}>
            Restrictions & Limits
          </Typography>
          <Stack spacing={2}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  name="minSubtotalCents"
                  label={t("min_subtotal")}
                  type="number"
                  size="small"
                  fullWidth
                  defaultValue={promo?.minSubtotalCents ?? ""}
                  helperText="Minimum order value in cents (e.g., 5000 = $50)"
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  name="maxDiscountCents"
                  label={t("max_discount")}
                  type="number"
                  size="small"
                  fullWidth
                  defaultValue={promo?.maxDiscountCents ?? ""}
                  helperText="Cap discount amount in cents"
                />
              </Grid>
            </Grid>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  name="maxRedemptions"
                  label={t("max_redemptions")}
                  type="number"
                  size="small"
                  fullWidth
                  defaultValue={promo?.maxRedemptions ?? ""}
                  helperText="Total redemptions allowed"
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  name="maxRedemptionsPerCustomer"
                  label={t("max_per_customer")}
                  type="number"
                  size="small"
                  fullWidth
                  defaultValue={promo?.maxRedemptionsPerCustomer ?? ""}
                  helperText="Per-customer limit (1 = one-time use)"
                />
              </Grid>
            </Grid>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  name="allowedCustomerId"
                  label={t("allowed_customer")}
                  size="small"
                  fullWidth
                  defaultValue={promo?.allowedCustomerId ?? ""}
                  helperText="Restrict to specific customer ID"
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  name="allowedPriceGroupCode"
                  label={t("allowed_price_group")}
                  size="small"
                  fullWidth
                  defaultValue={promo?.allowedPriceGroupCode ?? ""}
                  helperText="Restrict to price group code"
                />
              </Grid>
            </Grid>

            <FormControlLabel
              control={<Switch name="firstOrderOnly" defaultChecked={promo?.firstOrderOnly} />}
              label={
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  {t("first_order_only")}
                  <Tooltip title="Only customers who haven't placed an order can use this">
                    <Info fontSize="small" color="action" />
                  </Tooltip>
                </Box>
              }
            />
          </Stack>
        </Box>

        <Divider />

        {/* Notes Section */}
        <Box>
          <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 2 }}>
            Customer-Facing Notes
          </Typography>
          <TextField
            name="notes"
            label={t("notes")}
            placeholder={t("notes_placeholder")}
            size="small"
            fullWidth
            multiline
            minRows={3}
            defaultValue={promo?.notes ?? ""}
            helperText={t("notes_hint")}
          />
        </Box>

        <Divider />

        {/* Status Section */}
        <Box>
          <FormControlLabel
            control={<Switch name="isActive" defaultChecked={promo?.isActive ?? true} />}
            label={
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                {t("is_active")}
                <Typography variant="caption" color="text.secondary">
                  (Inactive promos won&apos;t be visible to customers)
                </Typography>
              </Box>
            }
          />
        </Box>

        {/* Submit Button */}
        <Button
          variant="contained"
          type="submit"
          size="large"
          disabled={isPending}
          startIcon={isPending ? <CircularProgress size={20} /> : promo ? <Edit /> : <Add />}
        >
          {isPending ? "Saving..." : submitLabel}
        </Button>
      </Stack>
    </form>
  );
}

interface PromoCardProps {
  promo: PromoDTO;
  locale: string;
}

function PromoCard({ promo, locale }: PromoCardProps) {
  const t = useTranslations("admin.promotions");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isPending, startTransition] = useTransition();

  const endsAtDate = promo.endsAt ? new Date(promo.endsAt) : null;
  const startsAtDate = promo.startsAt ? new Date(promo.startsAt) : null;
  const now = new Date();
  const isInactive = !promo.isActive || (endsAtDate && endsAtDate < now);
  const isUpcoming = startsAtDate && startsAtDate > now;

  const handleDelete = () => {
    const formData = new FormData();
    formData.append("locale", locale);
    formData.append("id", promo.id);
    formData.append("confirm", deleteConfirmText);
    startTransition(() => {
      deletePromo(formData);
      setDeleteDialogOpen(false);
    });
  };

  const handleTerminate = () => {
    const formData = new FormData();
    formData.append("locale", locale);
    formData.append("id", promo.id);
    startTransition(() => {
      terminatePromo(formData);
    });
  };

  return (
    <>
      <Accordion
        sx={{
          border: 1,
          borderColor: "divider",
          "&:before": { display: "none" },
          boxShadow: "none",
        }}
      >
        <AccordionSummary expandIcon={<ExpandMore />}>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ width: "100%", pr: 2 }}>
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="h6" fontWeight={700} sx={{ fontFamily: "monospace", mb: 0.5 }}>
                {promo.code}
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {isUpcoming && (
                  <Chip label="Upcoming" size="small" color="info" />
                )}
                {!isUpcoming && (
                  <Chip
                    label={isInactive ? t("status_inactive") : t("status_active")}
                    size="small"
                    color={isInactive ? "default" : "success"}
                    icon={isInactive ? <Cancel /> : <CheckCircle />}
                  />
                )}
                <Chip
                  label={
                    promo.type === "PERCENT_OFF"
                      ? `${promo.value}% off`
                      : promo.type === "FIXED_OFF"
                      ? `$${(Number(promo.value) / 100).toFixed(2)} off`
                      : "Fixed price"
                  }
                  size="small"
                  variant="outlined"
                />
                {promo.productIds.length > 0 && (
                  <Chip label={`${promo.productIds.length} products`} size="small" variant="outlined" />
                )}
              </Stack>
            </Box>
            <Stack direction="row" spacing={1}>
              <Tooltip title="Terminate now">
                <IconButton size="small" color="warning" onClick={(e) => { e.stopPropagation(); handleTerminate(); }}>
                  <Cancel />
                </IconButton>
              </Tooltip>
              <Tooltip title="Delete">
                <IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); setDeleteDialogOpen(true); }}>
                  <Delete />
                </IconButton>
              </Tooltip>
            </Stack>
          </Stack>
        </AccordionSummary>
        <AccordionDetails>
          <Box sx={{ pt: 2 }}>
            <PromoForm
              promo={promo}
              locale={locale}
              action={updatePromo}
              submitLabel={t("save")}
            />
          </Box>
        </AccordionDetails>
      </Accordion>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Delete Promotion</DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            This action cannot be undone. This will permanently delete the promo code <strong>{promo.code}</strong> and all its associated product targets.
          </Alert>
          <TextField
            fullWidth
            label={t("delete_confirm_label")}
            placeholder={promo.code}
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            helperText={t("delete_confirm_hint", { code: promo.code })}
            autoFocus
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleDelete}
            color="error"
            variant="contained"
            disabled={deleteConfirmText !== promo.code || isPending}
            startIcon={isPending ? <CircularProgress size={20} /> : <Delete />}
          >
            {isPending ? "Deleting..." : "Delete Promotion"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default function PromotionsPageClient({
  initialPromos,
  locale,
  errorMessage,
}: {
  initialPromos: PromoDTO[];
  locale: string;
  errorMessage: string | null;
}) {
  const t = useTranslations("admin.promotions");
  const [tabValue, setTabValue] = useState(0);
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("created") === "true") {
      setTabValue(1);
      router.replace(`/${locale}/dashboard/promotions`);
    }
  }, [searchParams, locale, router]);

  const activePromos = initialPromos.filter((p) => {
    const endsAtDate = p.endsAt ? new Date(p.endsAt) : null;
    return p.isActive && (!endsAtDate || endsAtDate >= new Date());
  });
  const inactivePromos = initialPromos.filter((p) => !activePromos.includes(p));

  return (
    <Box sx={{ p: { xs: 1, md: 0 } }}>
      {/* Header */}
      <Paper
        elevation={0}
        sx={{
          p: 3,
          mb: 3,
          background: (theme) =>
            `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.1)}, ${alpha(
              theme.palette.secondary.main,
              0.1
            )})`,
          border: 1,
          borderColor: "divider",
        }}
      >
        <Typography variant="h4" fontWeight={700} gutterBottom>
          {t("title")}
        </Typography>
        <Typography color="text.secondary">{t("subtitle")}</Typography>
        {errorMessage && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {errorMessage}
          </Alert>
        )}
      </Paper>

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs value={tabValue} onChange={(_, newValue) => setTabValue(newValue)}>
          <Tab label={`Create New Promotion`} />
          <Tab label={`Manage Promotions (${initialPromos.length})`} />
        </Tabs>
      </Paper>

      {/* Tab Panels */}
      {tabValue === 0 && (
        <Card>
          <CardContent sx={{ p: 3 }}>
            <PromoForm locale={locale} action={createPromo} submitLabel={t("create")} />
          </CardContent>
        </Card>
      )}

      {tabValue === 1 && (
        <Stack spacing={3}>
          {/* Active Promotions */}
          {activePromos.length > 0 && (
            <Box>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
                Active Promotions ({activePromos.length})
              </Typography>
              <Stack spacing={2}>
                {activePromos.map((promo) => (
                  <PromoCard key={promo.id} promo={promo} locale={locale} />
                ))}
              </Stack>
            </Box>
          )}

          {/* Inactive/Expired Promotions */}
          {inactivePromos.length > 0 && (
            <Box>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
                Inactive & Expired ({inactivePromos.length})
              </Typography>
              <Stack spacing={2}>
                {inactivePromos.map((promo) => (
                  <PromoCard key={promo.id} promo={promo} locale={locale} />
                ))}
              </Stack>
            </Box>
          )}

          {initialPromos.length === 0 && (
            <Paper sx={{ p: 4, textAlign: "center" }}>
              <Typography color="text.secondary">No promotions yet. Create your first one!</Typography>
            </Paper>
          )}
        </Stack>
      )}
    </Box>
  );
}
