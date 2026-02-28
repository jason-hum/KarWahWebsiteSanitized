"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  Alert,
  Box,
  Card,
  CardContent,
  Divider,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import ShoppingCartCheckoutIcon from "@mui/icons-material/ShoppingCartCheckout";
import { CheckoutProgressButton } from "@/components/checkout/CheckoutProgressButton";
import { Link } from "@/i18n/navigation";
import { useSWRConfig } from "swr";
import { CART_SUMMARY_KEY } from "@/lib/cart/types";
import {
  getAvailabilitySummary,
  getItemAvailabilityLabel,
  isItemLimited,
  isItemUnavailable,
} from "@/lib/cart/availability";
import { useSiteAssets } from "@/components/site-assets/SiteAssetProvider";

type CartItem = {
  id: string;
  item_number: string;
  qty: number;
  unitPriceSnapshotCents?: number | null;
  item_description_snap?: string | null;
  uom_snap?: string | null;
  item?: {
    selling_price?: number | string | null;
    desc_en?: string | null;
    desc_fr?: string | null;
    desc_zh?: string | null;
    thumb_url?: string | null;
    photo_file?: string | null;
  };
  availableQty?: number | null;
  isAvailable?: boolean;
};

type CartTotals = {
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  discountCents?: number;
  totalAfterDiscount?: number;
};

type CartResponse = {
  cartId?: string;
  items: CartItem[];
  totals: CartTotals;
  appliedPromo?: string | null;
};

type CheckoutForm = {
  name: string;
  email: string;
  phone: string;
  billingAddress: string;
  notes: string;
};

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format((cents ?? 0) / 100);
}

function toUnitCents(item: CartItem) {
  if (item.unitPriceSnapshotCents != null) return item.unitPriceSnapshotCents;
  const raw = item.item?.selling_price;
  const asNumber = typeof raw === "string" ? Number(raw) : raw ?? 0;
  return Math.round(asNumber * 100);
}

function productLabel(item: CartItem, locale: string) {
  const localized =
    locale === "fr"
      ? item.item?.desc_fr
      : locale === "zh"
        ? item.item?.desc_zh
        : item.item?.desc_en;
  return localized || item.item_description_snap || item.item_number;
}

function productImageSrc(item: CartItem) {
  return item.item?.thumb_url || "/thumbs/no_image_found.webp";
}

export default function CheckoutPage() {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const { logoPaths } = useSiteAssets();

  const [form, setForm] = useState<CheckoutForm>({
    name: "",
    email: "",
    phone: "",
    billingAddress: "",
    notes: "",
  });
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);
  const [totals, setTotals] = useState<CartTotals>({ subtotalCents: 0, taxCents: 0, totalCents: 0 });
  const [error, setError] = useState<string | null>(null);

  const loadCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.status === 401) {
        setUnauthorized(true);
        return;
      }

      const data: CartResponse = await res.json();
      setItems(data.items || []);
      setTotals(data.totals || { subtotalCents: 0, taxCents: 0, totalCents: 0 });
    } catch {
      setError(t("error"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const finalTotals = useMemo(() => {
    return {
      ...totals,
      totalAfterDiscount: totals.totalAfterDiscount ?? totals.totalCents,
      discountCents: totals.discountCents ?? 0,
    };
  }, [totals]);

  const availabilitySummary = getAvailabilitySummary(items);
  const { hasUnavailable, hasLimited } = availabilitySummary;

  const handleSubmit = async () => {
    if (hasUnavailable) {
      const msg = t("availability.cartUnavailable");
      setError(msg);
      throw new Error(msg);
    }

    if (hasLimited) {
      const msg = t("availability.cartLimited");
      setError(msg);
      throw new Error(msg);
    }

    if (!form.name.trim() || !form.phone.trim()) {
      const msg = t("missing_contact");
      setError(msg);
      throw new Error(msg);
    }

    setError(null);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactName: form.name.trim(),
          contactEmail: form.email.trim() || undefined,
          contactPhone: form.phone.trim(),
          billingAddress: form.billingAddress.trim() || undefined,
          notes: form.notes.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || t("error"));
      }

      await mutate(CART_SUMMARY_KEY, { lineItemCount: 0 }, { revalidate: false });
      router.push(`/checkout/confirmation?order=${data.orderId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error"));
      throw err;
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 320 }}>
        <Box
          sx={{
            position: "relative",
            width: 120,
            height: 120,
            animation: "logoPulse 1.35s ease-in-out infinite",
            "@keyframes logoPulse": {
              "0%": { transform: "scale(0.92)", opacity: 0.65 },
              "50%": { transform: "scale(1.05)", opacity: 1 },
              "100%": { transform: "scale(0.92)", opacity: 0.65 },
            },
          }}
        >
          <Image
            src={logoPaths.normal}
            alt={t("loading")}
            fill
            sizes="120px"
            priority
            style={{ objectFit: "contain" }}
          />
        </Box>
      </Box>
    );
  }

  if (unauthorized) {
    return (
      <Card sx={{ maxWidth: 720, mx: "auto", mt: 4 }}>
        <CardContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <Typography variant="h6">{t("login_required")}</Typography>
          <Typography variant="body2" color="text.secondary">
            {t("login_required_note")}
          </Typography>
          <Link href="/login" style={{ width: "fit-content" }}>
            <CheckoutProgressButton label={t("go_to_login")} />
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (!items.length) {
    return (
      <Box sx={{ maxWidth: 720, mx: "auto", mt: 4, px: { xs: 2, sm: 3 } }}>
        <Card variant="outlined">
          <CardContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <Typography variant="h6">{t("empty.title")}</Typography>
            <Typography variant="body2" color="text.secondary">
              {t("empty.subtitle")}
            </Typography>
            <Link href="/cart" style={{ width: "fit-content" }}>
              <CheckoutProgressButton label={t("empty.back_to_cart")} />
            </Link>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        maxWidth: 1200,
        mx: "auto",
        mt: 4,
        px: { xs: 2, sm: 3 },
        display: "grid",
        gridTemplateColumns: { md: "2fr 1.65fr" },
        gap: { xs: 2, md: 3 },
      }}
    >
      <Box sx={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: 2 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          {t("title")}
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 1 }}>
            {error}
          </Alert>
        )}
        {hasUnavailable && (
          <Alert severity="error" sx={{ mb: 1 }}>
            {t("availability.cartUnavailable")}
          </Alert>
        )}
        {!hasUnavailable && hasLimited && (
          <Alert severity="warning" sx={{ mb: 1 }}>
            {t("availability.cartLimited")}
          </Alert>
        )}
      </Box>

      <Box sx={{ display: "flex", flexDirection: "column", gap: 2, order: { xs: 2, md: 1 } }}>
        <Card variant="outlined">
          <CardContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {t("contact.title")}
            </Typography>

            <Stack spacing={1.5}>
              <TextField
                required
                label={t("contact.name")}
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              />
              <TextField
                label={t("contact.email")}
                type="email"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              />
              <TextField
                required
                label={t("contact.phone")}
                value={form.phone}
                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
              />
              <TextField
                label={t("contact.billing_address")}
                value={form.billingAddress}
                onChange={(e) => setForm((prev) => ({ ...prev, billingAddress: e.target.value }))}
                multiline
                minRows={2}
              />
              <TextField
                label={t("contact.notes")}
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                multiline
                minRows={2}
              />
            </Stack>

            <Divider />

            <CheckoutProgressButton
              label={t("place_order")}
              onSubmit={handleSubmit}
              variant="contained"
              fullWidth
            />

            <Typography variant="caption" color="text.secondary">
              {t("cod_note")}
            </Typography>
          </CardContent>
        </Card>
      </Box>

      <Card variant="outlined" sx={{ alignSelf: "start", order: { xs: 1, md: 2 } }}>
        <CardContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <ShoppingCartCheckoutIcon fontSize="small" color="primary" />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {t("summary.title")}
            </Typography>
          </Box>

          <Stack spacing={{ xs: 1.25, md: 1.5 }}>
            {items.map((item) => {
              const unitCents = toUnitCents(item);
              const lineTotal = unitCents * (item.qty ?? 0);
              const label = productLabel(item, locale);
              const secondary = [item.uom_snap, `SKU ${item.item_number}`].filter(Boolean).join(" • ");
              const availabilityLabel = getItemAvailabilityLabel(item, t);
              const availabilityColor = isItemUnavailable(item)
                ? "error.main"
                : isItemLimited(item)
                  ? "warning.main"
                  : undefined;

              return (
                <Box 
                  key={item.id} 
                  sx={{ 
                    display: "grid", 
                    gridTemplateColumns: { xs: "56px 1fr auto", md: "64px 1fr auto" }, 
                    alignItems: "center", 
                    columnGap: { xs: 1.25, md: 2 },
                    minHeight: { xs: 72, md: "auto" },
                  }}
                >
                  <Box
                    sx={{
                      width: { xs: 56, md: 64 },
                      height: { xs: 56, md: 64 },
                      position: "relative",
                      flexShrink: 0,
                      borderRadius: 1,
                      overflow: "hidden",
                      bgcolor: "grey.100",
                    }}
                  >
                    <Image
                      src={productImageSrc(item)}
                      alt={label}
                      fill
                      sizes="(max-width: 900px) 56px, 64px"
                      style={{ objectFit: "contain" }}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = "/thumbs/no_image_found.webp";
                      }}
                    />
                  </Box>

                  <Box sx={{ minWidth: 0, overflow: "hidden" }}>
                    <Typography 
                      sx={{ 
                        fontWeight: 600,
                        fontSize: { xs: 14, md: 16 },
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        lineHeight: { xs: 1.3, md: 1.4 },
                        mb: { xs: 0.25, md: 0.5 },
                      }}
                    >
                      {label}
                    </Typography>
                    <Typography 
                      variant="body2" 
                      color="text.secondary"
                      sx={{
                        fontSize: { xs: 11, md: 12 },
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {secondary}
                    </Typography>
                    {availabilityLabel && (
                      <Typography 
                        variant="caption" 
                        sx={{ 
                          mt: 0.25, 
                          fontWeight: 600, 
                          color: availabilityColor,
                          fontSize: { xs: 10, md: 11 },
                          display: "block",
                        }}
                      >
                        {availabilityLabel}
                      </Typography>
                    )}
                    <Typography 
                      variant="body2" 
                      color="text.secondary"
                      sx={{
                        fontSize: { xs: 11, md: 12 },
                        mt: { xs: 0.25, md: 0.5 },
                      }}
                    >
                      {t("summary.qty_price", { qty: item.qty, price: formatCurrency(unitCents) })}
                    </Typography>
                  </Box>

                  <Typography 
                    sx={{ 
                      fontWeight: 600, 
                      justifySelf: "end",
                      fontSize: { xs: 14, md: 16 },
                      whiteSpace: "nowrap",
                    }}
                  >
                    {formatCurrency(lineTotal)}
                  </Typography>
                </Box>
              );
            })}
          </Stack>

          <Divider />

          <Box sx={{ display: "flex", justifyContent: "space-between", color: "text.secondary" }}>
            <Typography>{t("summary.subtotal")}</Typography>
            <Typography className="total-animate">{formatCurrency(totals.subtotalCents)}</Typography>
          </Box>

          {finalTotals.discountCents > 0 && (
            <Box sx={{ display: "flex", justifyContent: "space-between", color: "success.main", fontWeight: 600 }}>
              <Typography>{t("summary.discount")}</Typography>
              <Typography>-{formatCurrency(finalTotals.discountCents)}</Typography>
            </Box>
          )}

          <Box sx={{ display: "flex", justifyContent: "space-between", color: "text.secondary" }}>
            <Typography>{t("summary.tax")}</Typography>
            <Typography className="total-animate">{formatCurrency(totals.taxCents)}</Typography>
          </Box>

          <Divider />

          <Box sx={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
            <Typography>{t("summary.total")}</Typography>
            <Typography className="total-animate">{formatCurrency(finalTotals.totalAfterDiscount)}</Typography>
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 400 }}>
            {t("summary.note")}
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
