"use client";

import * as React from "react";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Collapse,
  IconButton,
  Checkbox,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import {
  KeyboardArrowDown as ExpandMoreIcon,
  KeyboardArrowUp as ExpandLessIcon,
  Refresh as RefreshIcon,
  FileDownload as DownloadIcon,
  UploadFile as UploadIcon,
} from "@mui/icons-material";

interface OrderItem {
  id: string;
  qty: number;
  unitPrice: number;
  sku: string;
  name_en: string;
  product?: {
    item_number: string;
    desc_en: string;
    brand_en: string;
  };
}

interface Order {
  id: string;
  status: string;
  total: number;
  subtotal: number;
  tax: number;
  discount: number;
  currency: string;
  contactName: string;
  contactPhone: string;
  createdAt: string;
  customer: {
    name: string | null;
    kw_customer_id: number | null;
  };
  user: {
    name: string;
    email: string;
  };
  officialInvoiceUrl?: string | null;
  officialInvoiceStorageKey?: string | null;
  officialInvoiceUploadedAt?: string | null;
  items: OrderItem[];
}

interface Stats {
  pending: number;
  confirmed: number;
  today: number;
  fulfilled: number;
}

function OrderRow({
  order,
  onStatusChange,
  selected,
  onSelect,
  onDownload,
  onInvoiceUploadError,
  downloadLoading,
}: {
  order: Order;
  onStatusChange: () => void;
  selected: boolean;
  onSelect: (orderId: string) => void;
  onDownload: () => void;
  onInvoiceUploadError: (message: string) => void;
  downloadLoading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState(order.status);
  const [updating, setUpdating] = useState(false);
  const [invoiceUploading, setInvoiceUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatCurrency = (cents: number) => `$${(cents / 100).toFixed(2)}`;
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const statusColors: Record<string, "warning" | "info" | "success" | "error"> = {
    PENDING: "warning",
    CONFIRMED: "info",
    FULFILLED: "success",
    CANCELED: "error",
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setInvoiceUploading(true);
    try {
      const formData = new FormData();
      formData.append("invoice", file);
      const response = await fetch(`/api/admin/orders/${order.id}/invoice`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        const message =
          data && typeof data.error === "string"
            ? data.error
            : "Invoice upload failed";
        throw new Error(message);
      }

      onStatusChange();
    } catch (error) {
      onInvoiceUploadError(
        error instanceof Error ? error.message : "Failed to upload invoice"
      );
    } finally {
      setInvoiceUploading(false);
    }
  };

  const handleStatusUpdate = async () => {
    setUpdating(true);
    try {
      const response = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        setDialogOpen(false);
        onStatusChange();
      }
    } catch (error) {
      console.error("Error updating status:", error);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <>
      <TableRow sx={{ "& > *": { borderBottom: "unset" } }}>
        <TableCell padding="checkbox">
          <Checkbox
            size="small"
            checked={selected}
            onChange={() => onSelect(order.id)}
          />
        </TableCell>
        <TableCell>
          <IconButton size="small" onClick={() => setOpen(!open)}>
            {open ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </IconButton>
        </TableCell>
        <TableCell>
          <Typography variant="body2" sx={{ fontFamily: "monospace" }}>
            {order.id.slice(0, 8)}
          </Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {order.customer.name || "Unknown"}
          </Typography>
          {order.customer.kw_customer_id && (
            <Typography variant="caption" color="text.secondary">
              KW#{order.customer.kw_customer_id}
            </Typography>
          )}
        </TableCell>
        <TableCell>
          <Typography variant="body2">{formatDate(order.createdAt)}</Typography>
        </TableCell>
        <TableCell>
          <Chip
            label={order.status}
            color={statusColors[order.status]}
            size="small"
            onClick={() => setDialogOpen(true)}
            sx={{ cursor: "pointer" }}
          />
        </TableCell>
        <TableCell align="right">
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {formatCurrency(order.total)}
          </Typography>
        </TableCell>
        <TableCell align="right">
          <Typography variant="body2">{order.items.length}</Typography>
        </TableCell>
        <TableCell align="right" sx={{ minWidth: 170 }}>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            style={{ display: "none" }}
            onChange={handleFileChange}
          />
          <Stack direction="column" alignItems="flex-end" spacing={0.5}>
            <Button
              size="small"
              variant="text"
              startIcon={
                invoiceUploading ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <UploadIcon fontSize="inherit" />
                )
              }
              onClick={handleUploadClick}
              disabled={invoiceUploading}
              sx={{ textTransform: "none" }}
            >
              {order.officialInvoiceUrl ? "Replace" : "Upload"}
            </Button>
            <Button
              size="small"
              variant="text"
              startIcon={<DownloadIcon fontSize="inherit" />}
              component="a"
              href={order.officialInvoiceUrl ?? undefined}
              target="_blank"
              rel="noreferrer"
              disabled={!order.officialInvoiceUrl}
              sx={{ textTransform: "none" }}
            >
              Download
            </Button>
            {order.officialInvoiceUploadedAt && (
              <Typography variant="caption" color="text.secondary">
                Uploaded {formatDate(order.officialInvoiceUploadedAt)}
              </Typography>
            )}
          </Stack>
        </TableCell>
        <TableCell align="right">
          <Button
            size="small"
            variant="text"
            startIcon={
              downloadLoading ? (
                <CircularProgress size={16} />
              ) : (
                <DownloadIcon fontSize="inherit" />
              )
            }
            onClick={onDownload}
            disabled={downloadLoading}
          >
            Order Summary
          </Button>
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={9}>
          <Collapse in={open} timeout="auto" unmountOnExit>
            <Box sx={{ margin: 2 }}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    Contact Information
                  </Typography>
                  <Typography variant="body2">
                    {order.contactName} | {order.contactPhone}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {order.user.email}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    Items ({order.items.length})
                  </Typography>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                      <TableCell>Item #</TableCell>
                        <TableCell>Product</TableCell>
                        <TableCell align="right">Qty</TableCell>
                        <TableCell align="right">Unit Price</TableCell>
                        <TableCell align="right">Total</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {order.items.map((item) => (
                        <TableRow key={item.id}>
                        <TableCell>
                          {item.product?.item_number || item.sku || "—"}
                        </TableCell>
                          <TableCell>
                            {item.product?.desc_en || item.name_en}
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
                </Box>
                <Box>
                  <Stack spacing={0.5}>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2">Subtotal:</Typography>
                      <Typography variant="body2">
                        {formatCurrency(order.subtotal)}
                      </Typography>
                    </Stack>
                    {order.discount > 0 && (
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2" color="success.main">
                          Discount:
                        </Typography>
                        <Typography variant="body2" color="success.main">
                          -{formatCurrency(order.discount)}
                        </Typography>
                      </Stack>
                    )}
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2">Tax:</Typography>
                      <Typography variant="body2">
                        {formatCurrency(order.tax)}
                      </Typography>
                    </Stack>
                    <Divider />
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        Total:
                      </Typography>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        {formatCurrency(order.total)}
                      </Typography>
                    </Stack>
                  </Stack>
                </Box>
              </Stack>
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)}>
        <DialogTitle>Update Order Status</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Status</InputLabel>
            <Select
              value={newStatus}
              label="Status"
              onChange={(e) => setNewStatus(e.target.value)}
            >
              <MenuItem value="PENDING">Pending</MenuItem>
              <MenuItem value="CONFIRMED">Confirmed</MenuItem>
              <MenuItem value="FULFILLED">Fulfilled</MenuItem>
              <MenuItem value="CANCELED">Canceled</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleStatusUpdate}
            variant="contained"
            disabled={updating}
          >
            {updating ? <CircularProgress size={24} /> : "Update"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloadLoadingId, setDownloadLoadingId] = useState<string | null>(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("/api/admin/orders");
      if (!response.ok) throw new Error("Failed to fetch orders");
      const data = await response.json();
      setOrders(data.orders);
      setStats(data.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const groupedOrders = useMemo(() => {
    const buckets = new Map<string, Order[]>();
    const formatKey = (value: string) =>
      new Date(value).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });

    orders.forEach((order) => {
      const key = formatKey(order.createdAt);
      if (!buckets.has(key)) {
        buckets.set(key, []);
      }
      buckets.get(key)!.push(order);
    });

    return Array.from(buckets.entries()).map(([label, grouped]) => ({
      label,
      orders: grouped,
    }));
  }, [orders]);

  const toggleSelection = (orderId: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(orderId)
        ? prev.filter((id) => id !== orderId)
        : [...prev, orderId]
    );
  };

  const handleOrderDownload = async (orderId: string) => {
    setActionError(null);
    setDownloadLoadingId(orderId);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/order_summary`);
      if (!response.ok) {
        throw new Error("Failed to download invoice.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `order-${orderId}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to download invoice."
      );
    } finally {
      setDownloadLoadingId(null);
    }
  };

  const handleBulkDownload = async () => {
    if (!selectedOrderIds.length) {
      return;
    }

    setBulkLoading(true);
    setActionError(null);
    try {
      const response = await fetch("/api/admin/orders/bulk-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderIds: selectedOrderIds }),
      });

      if (!response.ok) {
        throw new Error("Failed to download selected invoices.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `orders-${new Date().toISOString().slice(0, 10)}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to download selected invoices."
      );
    } finally {
      setBulkLoading(false);
      setSelectedOrderIds([]);
    }
  };

  return (
    <Box sx={{ p: { xs: 1, md: 0 } }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 2, gap: 1 }}
      >
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Orders
        </Typography>
        <Button
          variant="outlined"
          size="small"
          startIcon={<RefreshIcon />}
          onClick={fetchOrders}
        >
          Refresh
        </Button>
      </Stack>

      {stats && (
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid size={{ xs: 12, md: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  Pending Orders
                </Typography>
                <Typography variant="h5" sx={{ mt: 0.5 }}>
                  {stats.pending}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  Confirmed
                </Typography>
                <Typography variant="h5" sx={{ mt: 0.5 }}>
                  {stats.confirmed}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  {"Today's Orders"}
                </Typography>
                <Typography variant="h5" sx={{ mt: 0.5 }}>
                  {stats.today}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  Fulfilled
                </Typography>
                <Typography variant="h5" sx={{ mt: 0.5 }}>
                  {stats.fulfilled}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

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

      {!loading && !error && orders.length === 0 && (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" color="text.secondary" align="center">
              No orders found
            </Typography>
          </CardContent>
        </Card>
      )}

      {!loading && !error && orders.length > 0 && (
        <>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
            <Button
              variant="contained"
              size="small"
              startIcon={<DownloadIcon />}
              onClick={handleBulkDownload}
              disabled={!selectedOrderIds.length || bulkLoading}
            >
              {bulkLoading ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                "Download selected invoices"
              )}
            </Button>
            <Typography variant="body2" color="text.secondary">
              {selectedOrderIds.length} selected
            </Typography>
          </Stack>

          {actionError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {actionError}
            </Alert>
          )}

          {groupedOrders.map(({ label, orders: groupOrders }) => (
            <Card variant="outlined" key={label} sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>
                  {label}
                </Typography>
                <Divider sx={{ mb: 1 }} />
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell padding="checkbox" />
                      <TableCell sx={{ width: 50 }} />
                      <TableCell>Order ID</TableCell>
                      <TableCell>Customer</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="right">Total</TableCell>
                      <TableCell align="right">Items</TableCell>
                    <TableCell align="right">Invoice</TableCell>
                      <TableCell align="right">Order Summary</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {groupOrders.map((order) => (
                      <OrderRow
                        key={order.id}
                        order={order}
                        onStatusChange={fetchOrders}
                        selected={selectedOrderIds.includes(order.id)}
                        onSelect={toggleSelection}
                        onDownload={() => handleOrderDownload(order.id)}
                        onInvoiceUploadError={(message) => setActionError(message)}
                        downloadLoading={downloadLoadingId === order.id}
                      />
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))}
        </>
      )}
    </Box>
  );
}
