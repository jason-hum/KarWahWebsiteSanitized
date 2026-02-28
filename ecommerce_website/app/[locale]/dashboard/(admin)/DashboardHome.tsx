"use client";

import * as React from "react";
import { Link } from "@/i18n/navigation";
import {
  Box,
  Typography,
  Badge,
  Grid,
  Card,
  CardContent,
  Button,
  Stack,
  Chip,
} from "@mui/material";
import {
  ReceiptLong as OrdersIcon,
  PeopleAlt as CustomersIcon,
  Inventory2 as ProductsIcon,
  InsertPhoto as FilesIcon,
  AssignmentInd as AccountsIcon,
  ShowChart as AnalyticsIcon,
  ChevronRight as ChevronRightIcon,
  LocalOffer as PromotionsIcon,
  MenuBook as BlogIcon,
  Layers as MerchIcon,
} from "@mui/icons-material";
import { useTranslations } from "next-intl";

function Sparkline({ data }: { data: number[] }) {
  const w = 300, h = 64, pad = 6;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const x = (i: number) => pad + (i * (w - 2 * pad)) / (data.length - 1);
  const y = (v: number) => h - pad - ((v - min) * (h - 2 * pad)) / (max - min || 1);
  const d = data.map((v, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(v)}`).join(" ");
  const area = `M${x(0)},${h - pad} ` + data.map((v, i) => `L${x(i)},${y(v)}`).join(" ") + ` L${x(data.length - 1)},${h - pad} Z`;
  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-label="last 7 days sales sparkline">
      <path d={area} fill="currentColor" opacity={0.12} />
      <path d={d} fill="none" stroke="currentColor" strokeWidth={2} />
    </svg>
  );
}

type DashboardMetrics = {
  orders: {
    pending: number;
    confirmed: number;
    fulfilled: number;
    canceled: number;
  };
  accountRequests: {
    pending: number;
    newToday: number;
  };
  promos: {
    active: number;
    endingSoon: number;
  };
  sales: {
    totalLast7dCents: number;
    dailyTotalsCents: number[];
  };
  catalog: {
    lowStock: number;
    missingImages: number;
    inventoryUnknown: number;
    overridePrices: number;
  };
  content: {
    blogsDraft: number;
    blogsScheduled: number;
    blogsPublished: number;
    merchListsActive: number;
  };
};

export default function DashboardHome({
  locale,
  metrics,
}: {
  locale: string;
  metrics: DashboardMetrics;
}) {
  const t = useTranslations("admin.home");
  const numberFormatter = React.useMemo(
    () => new Intl.NumberFormat(locale),
    [locale]
  );
  const currencyFormatter = React.useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "CAD",
        maximumFractionDigits: 0,
      }),
    [locale]
  );
  const formatNumber = React.useCallback(
    (value: number) => numberFormatter.format(value),
    [numberFormatter]
  );
  const formatCurrency = React.useCallback(
    (valueCents: number) => currencyFormatter.format(valueCents / 100),
    [currencyFormatter]
  );
  const sales7d = metrics.sales.dailyTotalsCents.map((value) => value / 100);
  const ordersQueue = metrics.orders.pending + metrics.orders.confirmed;
  const kpis = [
    {
      title: t("kpis.orders_queue_title"),
      value: formatNumber(ordersQueue),
      note: t("kpis.orders_queue_note", {
        pending: formatNumber(metrics.orders.pending),
        confirmed: formatNumber(metrics.orders.confirmed),
      }),
      icon: <OrdersIcon fontSize="small" />,
    },
    {
      title: t("kpis.account_requests_title"),
      value: formatNumber(metrics.accountRequests.pending),
      note: t("kpis.account_requests_note", {
        count: formatNumber(metrics.accountRequests.newToday),
      }),
      icon: <AccountsIcon fontSize="small" />,
    },
    {
      title: t("kpis.active_promos_title"),
      value: formatNumber(metrics.promos.active),
      note: t("kpis.active_promos_note", {
        count: formatNumber(metrics.promos.endingSoon),
      }),
      icon: <PromotionsIcon fontSize="small" />,
    },
    {
      title: t("kpis.sales_title"),
      value: formatCurrency(metrics.sales.totalLast7dCents),
      note: t("kpis.sales_note"),
      icon: <AnalyticsIcon fontSize="small" />,
      sparkline: true,
    },
  ];
  const pipeline = [
    {
      label: t("pipeline.pending_label"),
      value: formatNumber(metrics.orders.pending),
    },
    {
      label: t("pipeline.confirmed_label"),
      value: formatNumber(metrics.orders.confirmed),
    },
    {
      label: t("pipeline.fulfilled_label"),
      value: formatNumber(metrics.orders.fulfilled),
    },
    {
      label: t("pipeline.canceled_label"),
      value: formatNumber(metrics.orders.canceled),
    },
  ];
  const catalog = [
    {
      label: t("catalog.low_stock_label"),
      value: formatNumber(metrics.catalog.lowStock),
      href: "/dashboard/products?filter=low_stock",
    },
    {
      label: t("catalog.missing_images_label"),
      value: formatNumber(metrics.catalog.missingImages),
      href: "/dashboard/products?filter=missing_images",
    },
    {
      label: t("catalog.inventory_unknown_label"),
      value: formatNumber(metrics.catalog.inventoryUnknown),
      href: "/dashboard/products?filter=inventory_unknown",
    },
    {
      label: t("catalog.override_prices_label"),
      value: formatNumber(metrics.catalog.overridePrices),
      href: "/dashboard/products?filter=override_prices",
    },
  ];
  const content = [
    {
      label: t("content.blogs_draft_label"),
      value: formatNumber(metrics.content.blogsDraft),
      icon: <BlogIcon fontSize="small" />,
    },
    {
      label: t("content.blogs_scheduled_label"),
      value: formatNumber(metrics.content.blogsScheduled),
      icon: <BlogIcon fontSize="small" />,
    },
    {
      label: t("content.blogs_published_label"),
      value: formatNumber(metrics.content.blogsPublished),
      icon: <BlogIcon fontSize="small" />,
    },
    {
      label: t("content.merch_lists_label"),
      value: formatNumber(metrics.content.merchListsActive),
      icon: <MerchIcon fontSize="small" />,
    },
  ];
  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Grid container spacing={2}>
        {kpis.map((kpi) => (
          <Grid key={kpi.title} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card variant="outlined" sx={{ height: "100%" }}>
              <CardContent sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <Typography variant="subtitle2" color="text.secondary">
                    {kpi.title}
                  </Typography>
                  <Box sx={{ color: "text.secondary" }}>{kpi.icon}</Box>
                </Stack>
                <Typography variant="h4">{kpi.value}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {kpi.note}
                </Typography>
                {kpi.sparkline && (
                  <Box sx={{ mt: 1, color: "primary.main" }}>
                    <Sparkline data={sales7d} />
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2} sx={{ mt: 0.5 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card variant="outlined">
            <CardContent>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography variant="subtitle2" color="text.secondary">
                  {t("pipeline_title")}
                </Typography>
                <OrdersIcon fontSize="small" color="action" />
              </Stack>
              <Typography variant="caption" color="text.secondary">
                {t("pipeline_note")}
              </Typography>
              <Stack spacing={1} sx={{ mt: 2 }}>
                {pipeline.map((item) => (
                  <Box key={item.label} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <Typography variant="body2">{item.label}</Typography>
                    <Chip size="small" label={item.value} />
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card variant="outlined">
            <CardContent>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography variant="subtitle2" color="text.secondary">
                  {t("catalog_title")}
                </Typography>
                <ProductsIcon fontSize="small" color="action" />
              </Stack>
              <Typography variant="caption" color="text.secondary">
                {t("catalog_note")}
              </Typography>
              <Stack spacing={0} sx={{ mt: 2 }}>
                {catalog.map((item) => (
                  <Box
                    key={item.label}
                    component={Link}
                    href={item.href}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      textDecoration: "none",
                      color: "inherit",
                      borderRadius: 1,
                      px: 1,
                      py: 0.5,
                      "&:hover": {
                        backgroundColor: "action.hover",
                      },
                    }}
                  >
                    <Typography variant="body2">{item.label}</Typography>
                    <Typography variant="subtitle2">{item.value}</Typography>
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card variant="outlined">
            <CardContent>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography variant="subtitle2" color="text.secondary">
                  {t("content_title")}
                </Typography>
                <BlogIcon fontSize="small" color="action" />
              </Stack>
              <Typography variant="caption" color="text.secondary">
                {t("content_note")}
              </Typography>
              <Stack spacing={1.2} sx={{ mt: 2 }}>
                {content.map((item) => (
                  <Box key={item.label} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Box sx={{ color: "text.secondary" }}>{item.icon}</Box>
                      <Typography variant="body2">{item.label}</Typography>
                    </Stack>
                    <Typography variant="subtitle2">{item.value}</Typography>
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mt: 0.5 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                {t("quick_links_title")}
              </Typography>
              <Grid container spacing={1.5}>
                {[
                  { href: "/dashboard/orders", label: t("quick_links.create_order"), icon: <OrdersIcon fontSize="small" /> },
                  { href: "/dashboard/customers", label: t("quick_links.new_customer"), icon: <CustomersIcon fontSize="small" /> },
                  { href: "/dashboard/products", label: t("quick_links.add_product"), icon: <ProductsIcon fontSize="small" /> },
                  { href: "/dashboard/files", label: t("quick_links.upload_files"), icon: <FilesIcon fontSize="small" /> },
                  { href: "/dashboard/account-requests", label: t("quick_links.review_requests"), icon: <AccountsIcon fontSize="small" /> },
                ].map((a) => (
                  <Grid key={a.href} size={{ xs: 12, md: 6 }}>
                    <Button
                      component={Link}
                      href={a.href}
                      variant="outlined"
                      fullWidth
                      sx={{ justifyContent: "flex-start", gap: 1 }}
                      endIcon={<ChevronRightIcon sx={{ color: "text.disabled" }} />}
                    >
                      {a.icon}
                      {a.label}
                    </Button>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                {t("recent_activity_title")}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {t("recent_activity_placeholder")}
              </Typography>
              <Box sx={{ display: "grid", gap: 1, fontSize: 14, mt: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <Badge color="default">{t("recent_activity_labels.payment")}</Badge>
                  <span>{t("recent_activity.payment")}</span>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <Badge color="default">{t("recent_activity_labels.order")}</Badge>
                  <span>{t("recent_activity.order")}</span>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <Badge color="default">{t("recent_activity_labels.low_stock")}</Badge>
                  <span>{t("recent_activity.low_stock")}</span>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <Badge color="default">{t("recent_activity_labels.account")}</Badge>
                  <span>{t("recent_activity.account")}</span>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
