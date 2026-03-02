"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Alert,
  Collapse,
  IconButton,
  Tabs,
  Tab,
  Stack,
  Divider,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import {
  KeyboardArrowDown as ExpandMoreIcon,
  KeyboardArrowUp as ExpandLessIcon,
  Receipt as ReceiptIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Schedule as ScheduleIcon,
  Download as DownloadIcon,
} from "@mui/icons-material";
import { useTranslations } from "next-intl";

interface InvoiceItem {
  id: string;
  productId: string;
  qty: number;
  unitPrice: number;
  sku: string;
  name_en: string;
  product?: {
    item_number: string;
    sku: string;
    desc_en: string;
    brand_code: string;
  };
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  orderIds: string[];
  createdAt: string;
  dueDate: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  amountPaid: number;
  amountDue: number;
  status: "PAID" | "UNPAID" | "OVERDUE";
  paymentMethod: string;
  currency: string;
  itemCount: number;
  customer?: {
    name: string;
  };
  items?: InvoiceItem[];
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  billingAddress?: string;
}

interface InvoiceSummary {
  totalBalance: number;
  overdueBalance: number;
  unpaidCount: number;
  overdueCount: number;
}

function InvoiceStatusChip({ status, label }: { status: string; label: string }) {
  const statusConfig: Record<
    string,
    { color: "success" | "warning" | "error"; icon: React.ReactNode }
  > = {
    PAID: { color: "success", icon: <CheckCircleIcon fontSize="small" /> },
    UNPAID: { color: "warning", icon: <ScheduleIcon fontSize="small" /> },
    OVERDUE: { color: "error", icon: <WarningIcon fontSize="small" /> },
  };

  const config = statusConfig[status] || statusConfig.UNPAID;

  return (
    <Chip
      icon={config.icon as React.ReactElement}
      label={label}
      color={config.color}
      size="small"
      sx={{ fontWeight: 500 }}
    />
  );
}

function InvoiceDetailDialog({
  invoiceId,
  open,
  onClose,
  t,
}: {
  invoiceId: string | null;
  open: boolean;
  onClose: () => void;
  t: ReturnType<typeof useTranslations>;
}) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (invoiceId && open) {
      fetchInvoiceDetails(invoiceId);
    }
  }, [invoiceId, open]);

  const fetchInvoiceDetails = async (id: string) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/invoices/${id}`);
      if (!response.ok) throw new Error("Failed to fetch invoice");
      const data = await response.json();
      setInvoice(data.invoice);
    } catch (error) {
      console.error("Error fetching invoice:", error);
    } finally {
      setLoading(false);
    }
  };


  const formatCurrency = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">{t("details.title")}</Typography>
          {invoice && (
            <InvoiceStatusChip
              status={invoice.status}
              label={t(`status.${invoice.status}` as Parameters<typeof t>[0])}
            />
          )}
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        {loading && (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
            <CircularProgress />
          </Box>
        )}

        {!loading && invoice && (
          <Stack spacing={3}>
            <Box>
              <Typography variant="h6" gutterBottom>
                {invoice.invoiceNumber}
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <Typography variant="body2" color="text.secondary">
                    {t("details.invoice_date")}
                  </Typography>
                  <Typography variant="body1">
                    {formatDate(invoice.createdAt)}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Typography variant="body2" color="text.secondary">
                    {t("details.due_date")}
                  </Typography>
                  <Typography variant="body1">
                    {formatDate(invoice.dueDate)}
                  </Typography>
                </Grid>
                {invoice.contactName && (
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">
                      {t("details.contact")}
                    </Typography>
                    <Typography variant="body1">{invoice.contactName}</Typography>
                    {invoice.contactPhone && (
                      <Typography variant="body2">{invoice.contactPhone}</Typography>
                    )}
                  </Grid>
                )}
                {invoice.billingAddress && (
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="body2" color="text.secondary">
                      {t("details.billing_address")}
                    </Typography>
                    <Typography variant="body2">{invoice.billingAddress}</Typography>
                  </Grid>
                )}
              </Grid>
            </Box>

            <Divider />

            {invoice.items && invoice.items.length > 0 && (
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  {t("details.line_items")}
                </Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>{t("details.product")}</TableCell>
                        <TableCell>{t("details.sku")}</TableCell>
                        <TableCell align="right">{t("details.qty")}</TableCell>
                        <TableCell align="right">{t("details.unit_price")}</TableCell>
                        <TableCell align="right">{t("details.total")}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {invoice.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            {item.product?.desc_en || item.name_en}
                          </TableCell>
                          <TableCell sx={{ fontFamily: "monospace", fontSize: "0.85rem" }}>
                            {item.sku}
                          </TableCell>
                          <TableCell align="right">{item.qty}</TableCell>
                          <TableCell align="right">
                            {formatCurrency(item.unitPrice)}
                          </TableCell>
                          <TableCell align="right">
                            {formatCurrency(item.unitPrice * item.qty)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}

            <Divider />

            <Box>
              <Stack spacing={1}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2">{t("details.subtotal")}:</Typography>
                  <Typography variant="body2">
                    {formatCurrency(invoice.subtotal)}
                  </Typography>
                </Stack>
                {invoice.discount > 0 && (
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="success.main">
                      {t("details.discount")}:
                    </Typography>
                    <Typography variant="body2" color="success.main">
                      -{formatCurrency(invoice.discount)}
                    </Typography>
                  </Stack>
                )}
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2">{t("details.tax")}:</Typography>
                  <Typography variant="body2">
                    {formatCurrency(invoice.tax)}
                  </Typography>
                </Stack>
                <Divider />
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {t("details.total_amount")}:
                  </Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {formatCurrency(invoice.total)}
                  </Typography>
                </Stack>
                {invoice.amountPaid > 0 && (
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="success.main">
                      {t("details.amount_paid")}:
                    </Typography>
                    <Typography variant="body2" color="success.main">
                      {formatCurrency(invoice.amountPaid)}
                    </Typography>
                  </Stack>
                )}
                {invoice.amountDue > 0 && (
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      {t("details.amount_due")}:
                    </Typography>
                    <Typography
                      variant="subtitle2"
                      sx={{ fontWeight: 600 }}
                      color={invoice.status === "OVERDUE" ? "error" : "inherit"}
                    >
                      {formatCurrency(invoice.amountDue)}
                    </Typography>
                  </Stack>
                )}
              </Stack>
            </Box>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t("actions.close")}</Button>
        {invoice && (
          <Button startIcon={<DownloadIcon />} disabled>
            {t("actions.download_pdf")}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

function InvoiceRow({
  invoice,
  t,
}: {
  invoice: Invoice;
  t: ReturnType<typeof useTranslations>;
}) {
  const [open, setOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  const formatCurrency = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <>
      <TableRow
        sx={{
          "& > *": { borderBottom: "unset" },
          "&:hover": { bgcolor: "action.hover" },
        }}
      >
        <TableCell>
          <IconButton
            aria-label="expand row"
            size="small"
            onClick={() => setOpen(!open)}
          >
            {open ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </IconButton>
        </TableCell>
        <TableCell>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {invoice.invoiceNumber}
          </Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2">{formatDate(invoice.createdAt)}</Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2">{formatDate(invoice.dueDate)}</Typography>
        </TableCell>
        <TableCell>
          <InvoiceStatusChip
            status={invoice.status}
            label={t(`status.${invoice.status}` as Parameters<typeof t>[0])}
          />
        </TableCell>
        <TableCell align="right">
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {formatCurrency(invoice.total)}
          </Typography>
        </TableCell>
        <TableCell align="right">
          <Typography
            variant="body2"
            sx={{ fontWeight: 600 }}
            color={invoice.amountDue > 0 ? "error.main" : "success.main"}
          >
            {formatCurrency(invoice.amountDue)}
          </Typography>
        </TableCell>
        <TableCell align="right">
          <Button
            size="small"
            variant="outlined"
            onClick={() => setDetailDialogOpen(true)}
          >
            {t("actions.view")}
          </Button>
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={8}>
          <Collapse in={open} timeout="auto" unmountOnExit>
            <Box sx={{ margin: 2 }}>
              <Stack spacing={1}>
                <Typography variant="body2" color="text.secondary">
                  {t("payment_method")}: {invoice.paymentMethod}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {t("details.line_items")}: {invoice.itemCount}
                </Typography>
              </Stack>
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>

      <InvoiceDetailDialog
        invoiceId={invoice.id}
        open={detailDialogOpen}
        onClose={() => setDetailDialogOpen(false)}
        t={t}
      />
    </>
  );
}

export default function InvoicesPage() {
  const t = useTranslations("invoices");
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [summary, setSummary] = useState<InvoiceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    fetchInvoices(statusFilter);
  }, [statusFilter]);

  const fetchInvoices = async (status: string) => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (status !== "all") {
        params.set("status", status);
      }

      const response = await fetch(`/api/invoices?${params.toString()}`);
      if (!response.ok) {
        throw new Error("Failed to fetch invoices");
      }

      const data = await response.json();
      setInvoices(data.invoices);
      setSummary(data.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: string) => {
    setStatusFilter(newValue);
  };

  const formatCurrency = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 3 }}>
          {t("title")}
        </Typography>

        {summary && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    {t("summary.total_balance")}
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 600, mt: 1 }}>
                    {formatCurrency(summary.totalBalance)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card variant="outlined" sx={{ borderColor: "error.main" }}>
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    {t("summary.overdue_balance")}
                  </Typography>
                  <Typography
                    variant="h5"
                    sx={{ fontWeight: 600, mt: 1 }}
                    color="error"
                  >
                    {formatCurrency(summary.overdueBalance)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    {t("summary.unpaid_count")}
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 600, mt: 1 }}>
                    {summary.unpaidCount}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    {t("summary.overdue_count")}
                  </Typography>
                  <Typography
                    variant="h5"
                    sx={{ fontWeight: 600, mt: 1 }}
                    color="error"
                  >
                    {summary.overdueCount}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}
      </Box>

      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Tabs
            value={statusFilter}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab label={t("tabs.all")} value="all" />
            <Tab label={t("tabs.unpaid")} value="unpaid" />
            <Tab label={t("tabs.overdue")} value="overdue" />
            <Tab label={t("tabs.paid")} value="paid" />
          </Tabs>
        </CardContent>
      </Card>

      {loading && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {!loading && !error && invoices.length === 0 && (
        <Card variant="outlined">
          <CardContent>
            <Box sx={{ py: 8, textAlign: "center" }}>
              <ReceiptIcon
                sx={{ fontSize: 64, color: "text.disabled", mb: 2 }}
              />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {t("empty.title")}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                {statusFilter === "all"
                  ? t("empty.subtitle")
                  : t("empty.subtitle_filter", {
                      status: t(`tabs.${statusFilter}` as Parameters<typeof t>[0]),
                    })}
              </Typography>
            </Box>
          </CardContent>
        </Card>
      )}

      {!loading && !error && invoices.length > 0 && (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 50 }} />
                <TableCell>{t("table.invoice_number")}</TableCell>
                <TableCell>{t("table.invoice_date")}</TableCell>
                <TableCell>{t("table.due_date")}</TableCell>
                <TableCell>{t("table.status")}</TableCell>
                <TableCell align="right">{t("table.total")}</TableCell>
                <TableCell align="right">{t("table.amount_due")}</TableCell>
                <TableCell align="right">{t("table.actions")}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {invoices.map((invoice) => (
                <InvoiceRow key={invoice.id} invoice={invoice} t={t} />
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
