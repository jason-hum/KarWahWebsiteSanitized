"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Typography,
} from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import DownloadIcon from "@mui/icons-material/Download";
import PersonIcon from "@mui/icons-material/Person";
import EmailIcon from "@mui/icons-material/Email";
import PhoneIcon from "@mui/icons-material/Phone";
import HomeIcon from "@mui/icons-material/Home";
import { CheckoutProgressButton } from "@/components/checkout/CheckoutProgressButton";
import { Link } from "@/i18n/navigation";
import { useSiteAssets } from "@/components/site-assets/SiteAssetProvider";

type OrderItem = {
  id: string;
  sku: string;
  productId: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  name_en?: string | null;
  name_fr?: string | null;
  name_zh?: string | null;
};

type OrderResponse = {
  orderId: string;
  status: string;
  currency: string;
  totals: {
    subtotalCents: number;
    discountCents: number;
    taxCents: number;
    totalCents: number;
    totalAfterDiscount: number;
  };
  contact: {
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    billingAddress?: string | null;
    notes?: string | null;
  };
  items: OrderItem[];
};

function formatCurrency(cents: number, currency = "CAD") {
  return new Intl.NumberFormat("en-CA", { style: "currency", currency }).format((cents ?? 0) / 100);
}

export default function ConfirmationPage() {
  const t = useTranslations("checkout.confirmation");
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order");
  const { logoPaths } = useSiteAssets();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      if (!orderId) {
        setError(t("missing_order"));
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`/api/checkout/${orderId}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || t("error"));
        }
        setOrder(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : t("error"));
      } finally {
        setLoading(false);
      }
    };

    run();
  }, [orderId, t]);

  const totals = useMemo(() => order?.totals, [order]);

  const downloadOrderSummary = async () => {
    if (!order) return;

    setInvoiceError(null);
    setInvoiceLoading(true);

    try {
      const response = await fetch(`/api/orders/${order.orderId}/order_summary`, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Failed to download order summary.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `order-${order.orderId}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setInvoiceError(err instanceof Error ? err.message : t("error"));
    } finally {
      setInvoiceLoading(false);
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

  if (error || !order) {
    return (
      <Box sx={{ maxWidth: 720, mx: "auto", mt: 4, px: { xs: 2, sm: 3 }, display: "flex", flexDirection: "column", gap: 2 }}>
        <Alert severity="error">{error || t("error")}</Alert>
        <Link href="/cart" style={{ width: "fit-content" }}>
          <CheckoutProgressButton label={t("back_to_cart")} />
        </Link>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1200, mx: "auto", mt: 4, px: { xs: 2, sm: 3 } }}>
      {/* Success Header */}
      <Card 
        variant="outlined"
        sx={{ 
          mb: 3,
          borderColor: "success.main",
          bgcolor: "success.50",
        }}
      >
        <CardContent>
          <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2 }}>
            <CheckCircleOutlineIcon 
              sx={{ 
                fontSize: 48,
                color: "success.main",
                flexShrink: 0,
              }} 
            />
            <Box sx={{ flex: 1 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1 }}>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  {t("card.title")}
                </Typography>
                <Chip 
                  label={`#${order.orderId}`}
                  size="small"
                  color="primary"
                  sx={{ fontWeight: 600 }}
                />
              </Box>
              <Typography variant="body1" color="text.secondary">
                {t("card.next_step")}
              </Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Main Content Grid */}
      <Box 
        sx={{ 
          display: "grid", 
          gridTemplateColumns: { xs: "1fr", md: "2fr 1.65fr" }, 
          gap: 3,
        }}
      >
        {/* Left Column - Contact Info */}
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {/* Contact Information Card */}
          <Card variant="outlined">
            <CardContent>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                <PersonIcon fontSize="small" color="primary" />
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {t("contact.title")}
                </Typography>
              </Box>
              
              <Stack spacing={2}>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {order.contact.name || t("contact.unknown")}
                  </Typography>
                </Box>

                {order.contact.phone && (
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <PhoneIcon sx={{ fontSize: 18, color: "text.secondary" }} />
                    <Typography variant="body2" color="text.secondary">
                      {order.contact.phone}
                    </Typography>
                  </Box>
                )}

                {order.contact.email && (
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <EmailIcon sx={{ fontSize: 18, color: "text.secondary" }} />
                    <Typography variant="body2" color="text.secondary">
                      {order.contact.email}
                    </Typography>
                  </Box>
                )}

                {order.contact.billingAddress && (
                  <Box sx={{ display: "flex", alignItems: "start", gap: 1 }}>
                    <HomeIcon sx={{ fontSize: 18, color: "text.secondary", mt: 0.25 }} />
                    <Typography variant="body2" color="text.secondary">
                      {order.contact.billingAddress}
                    </Typography>
                  </Box>
                )}

                {order.contact.notes && (
                  <>
                    <Divider />
                    <Box>
                      <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 0.5 }}>
                        Notes
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {order.contact.notes}
                      </Typography>
                    </Box>
                  </>
                )}
              </Stack>
            </CardContent>
          </Card>

          {/* Continue Shopping Button */}
          <Link href="/" style={{ textDecoration: "none" }}>
            <Button
              fullWidth
              variant="outlined"
              sx={{ textTransform: "none" }}
            >
              Continue Shopping
            </Button>
          </Link>
        </Box>

        {/* Right Column - Order Summary */}
        <Card variant="outlined" sx={{ alignSelf: "start" }}>
          <CardContent>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
              <ReceiptLongIcon fontSize="small" color="primary" />
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {t("summary")}
              </Typography>
            </Box>

            <Stack spacing={2} sx={{ mb: 2 }}>
              {order.items.map((item) => (
                <Box key={item.id}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, mb: 0.5 }}>
                    <Typography sx={{ fontWeight: 600 }}>
                      {item.name_en || item.sku}
                    </Typography>
                    <Typography sx={{ fontWeight: 600 }}>
                      {formatCurrency(item.lineTotal, order.currency)}
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {t("qty_price", { qty: item.qty, price: formatCurrency(item.unitPrice, order.currency) })}
                  </Typography>
                </Box>
              ))}
            </Stack>

            <Divider />

            <Stack spacing={1.5} sx={{ my: 2 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography color="text.secondary">{t("subtotal")}</Typography>
                <Typography>{formatCurrency(totals?.subtotalCents ?? 0, order.currency)}</Typography>
              </Box>

              {totals && totals.discountCents > 0 && (
                <Box sx={{ display: "flex", justifyContent: "space-between", color: "success.main", fontWeight: 600 }}>
                  <Typography>{t("discount")}</Typography>
                  <Typography>-{formatCurrency(totals.discountCents, order.currency)}</Typography>
                </Box>
              )}

              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography color="text.secondary">{t("tax")}</Typography>
                <Typography>{formatCurrency(totals?.taxCents ?? 0, order.currency)}</Typography>
              </Box>
            </Stack>

            <Divider />

            <Box sx={{ display: "flex", justifyContent: "space-between", fontWeight: 700, mt: 2 }}>
              <Typography>{t("total")}</Typography>
              <Typography>{formatCurrency(totals?.totalAfterDiscount ?? totals?.totalCents ?? 0, order.currency)}</Typography>
            </Box>

            <Stack spacing={1} sx={{ mt: 3 }}>
              <Button
                variant="contained"
                fullWidth
                startIcon={<DownloadIcon />}
                onClick={downloadOrderSummary}
                disabled={invoiceLoading}
                sx={{ textTransform: "none" }}
              >
                {invoiceLoading ? t("loading") : t("download_summary")}
              </Button>
              {invoiceError && (
                <Alert severity="error">{invoiceError}</Alert>
              )}
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
