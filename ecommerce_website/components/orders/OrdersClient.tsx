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
  List,
  ListItem,
  ListItemText,
  useTheme,
  useMediaQuery,
  Menu,
  MenuItem,
  ListItemIcon,
  Tooltip,
} from "@mui/material";
import {
  KeyboardArrowDown as ExpandMoreIcon,
  KeyboardArrowUp as ExpandLessIcon,
  LocalShipping as ShippingIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Schedule as ScheduleIcon,
  Receipt as ReceiptIcon,
  Refresh as RefreshIcon,
  FilterList as FilterListIcon,
  Download as DownloadIcon,
} from "@mui/icons-material";
import { ReorderDialog } from "@/components/orders/ReorderDialog";
import OrdersGuestState from "@/components/orders/OrdersGuestState";

interface OrderItem {
  id: string;
  productId: string;
  qty: number;
  unitPrice: number;
  sku: string;
  name_en: string;
  name_fr: string;
  name_zh: string;
  product?: {
    item_number: string;
    sku: string;
    desc_en: string;
    desc_fr: string;
    desc_zh: string;
    brand_code: string;
  };
}

interface Order {
  id: string;
  status: string;
  currency: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentMethod: string;
  contactName: string;
  contactEmail?: string;
  contactPhone: string;
  billingAddress?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  customer?: {
    name: string;
    netDays?: number | null;
  };
  user?: {
    id: string;
    name: string;
    email?: string;
  };
  officialInvoiceUrl?: string | null;
}

function OrderStatusChip({ status }: { status: string }) {
  const statusConfig: Record<
    string,
    { color: "warning" | "info" | "success" | "error"; icon: React.ReactNode }
  > = {
    PENDING: { color: "warning", icon: <ScheduleIcon fontSize="small" /> },
    CONFIRMED: { color: "info", icon: <ReceiptIcon fontSize="small" /> },
    FULFILLED: { color: "success", icon: <CheckCircleIcon fontSize="small" /> },
    CANCELED: { color: "error", icon: <CancelIcon fontSize="small" /> },
  };

  const config = statusConfig[status] || statusConfig.PENDING;

  return (
    <Chip
      icon={config.icon as React.ReactElement}
      label={status}
      color={config.color}
      size="small"
      sx={{ fontWeight: 500 }}
    />
  );
}

// Mobile Components
function SummaryRow({
  label,
  value,
  strong,
  emphasize,
}: {
  label: string;
  value: string;
  strong?: boolean;
  emphasize?: boolean;
}) {
  return (
    <Stack direction="row" justifyContent="space-between">
      <Typography
        variant={strong ? "subtitle2" : "body2"}
        color={emphasize ? "success.main" : "text.primary"}
      >
        {label}
      </Typography>
      <Typography
        variant={strong ? "subtitle2" : "body2"}
        sx={{ fontWeight: strong ? 700 : 500 }}
        color={emphasize ? "success.main" : "text.primary"}
      >
        {value}
      </Typography>
    </Stack>
  );
}

function MobileOrderCard({
  order,
  onReorder,
}: {
  order: Order;
  onReorder: (id: string) => void;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const previewItems = React.useMemo(() => {
    return order.items.slice(0, 2).map((item) => {
      const name = item.product?.desc_en || item.name_en;
      return `${item.qty}× ${name}`;
    });
  }, [order.items]);

  const formatCurrency = (cents: number) => `$${(cents / 100).toFixed(2)}`;
  const formatDate = (s: string) =>
    new Date(s).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  const getPaymentLabel = () => {
    const netDays = order.customer?.netDays;
    if (typeof netDays === "number") {
      return netDays === 0 ? "COD" : `Net ${netDays}`;
    }
    return order.paymentMethod || "COD";
  };

  const invoiceTooltip = order.officialInvoiceUrl
    ? "Download official invoice"
    : "Invoice not available yet";

  return (
    <Card variant="outlined" sx={{ borderRadius: 3, maxWidth: "100%" }}>
      <CardContent sx={{ p: 2 }}>
        <Stack spacing={1}>
          {/* Status + Total */}
          <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
            <OrderStatusChip status={order.status} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {formatCurrency(order.total)}
            </Typography>
          </Stack>

          {/* Date + Item count */}
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="caption" color="text.secondary">
              {formatDate(order.createdAt)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {order.items.length} items
            </Typography>
          </Stack>

          {/* Collapsed preview (make the card feel less hollow) */}
          {!expanded && order.items.length > 0 && (
            <Stack spacing={0.25}>
              {previewItems.map((line, idx) => (
                <Typography
                  key={`${order.id}-preview-${idx}`}
                  variant="body2"
                  color="text.secondary"
                  noWrap
                  sx={{
                    fontSize: "0.75rem",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {line}
                </Typography>
              ))}
              {order.items.length > 2 && (
                <Typography variant="caption" color="text.secondary">
                  +{order.items.length - 2} more
                </Typography>
              )}
            </Stack>
          )}

          {/* Details (text) + Reorder (smaller primary) */}
          {!expanded && (
            <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
              <Button
                variant="text"
                onClick={() => setExpanded(true)}
                endIcon={<ExpandMoreIcon />}
                sx={{
                  borderRadius: 2,
                  textTransform: "none",
                  px: 0.75,
                  minHeight: 40,
                }}
              >
                Details
              </Button>

              <Button
                variant="contained"
                size="small"
                onClick={() => onReorder(order.id)}
                sx={{
                  borderRadius: 2,
                  minHeight: 40,
                  flexShrink: 0,
                  px: 1.5,
                }}
              >
                Reorder items
              </Button>
            </Stack>
          )}

          {/* Expanded details */}
          {expanded && (
            <Collapse in={expanded}>
              <Stack spacing={1.25}>
                {/* Collapse button */}
                <Button
                  variant="text"
                  onClick={() => setExpanded(false)}
                  endIcon={<ExpandLessIcon />}
                  sx={{
                    borderRadius: 2,
                    textTransform: "none",
                    px: 0.75,
                    minHeight: 40,
                  }}
                >
                  Details
                </Button>

                <Typography variant="body2" color="text.secondary">
                  Order ID: {order.id.slice(0, 8)}…
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Placed by: {order.user?.name ?? "—"}
                </Typography>

                <Stack spacing={0.5}>
                  <Chip
                    icon={<ShippingIcon fontSize="small" />}
                    label={getPaymentLabel()}
                    size="small"
                    variant="outlined"
                  />
                  <Typography variant="body2" color="text.secondary">
                    Contact: {order.contactName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {order.contactPhone}
                  </Typography>
                  {order.notes && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      Notes: {order.notes}
                    </Typography>
                  )}
                </Stack>

                <Box>
                  <Tooltip title={invoiceTooltip} arrow>
                    <span style={{ display: "inline-flex" }}>
                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<ReceiptIcon fontSize="small" />}
                        component="a"
                        href={order.officialInvoiceUrl ?? undefined}
                        target="_blank"
                        rel="noreferrer"
                        disabled={!order.officialInvoiceUrl}
                        sx={{ textTransform: "none" }}
                      >
                        Invoice
                      </Button>
                    </span>
                  </Tooltip>
                </Box>

                <Divider />

                <Stack spacing={0.5}>
                  <Typography variant="subtitle2">Items</Typography>
                  <List dense disablePadding>
                    {order.items.map((item) => {
                      const name = item.product?.desc_en || item.name_en;
                      const lineTotal = item.unitPrice * item.qty;
                      return (
                        <ListItem key={item.id} disableGutters sx={{ py: 0.5 }}>
                          <ListItemText
                            primaryTypographyProps={{ variant: "body2", sx: { fontWeight: 600 } }}
                            secondaryTypographyProps={{ variant: "body2", color: "text.secondary" }}
                            primary={name}
                            secondary={`${item.sku} · qty ${item.qty} · ${formatCurrency(item.unitPrice)} ea`}
                          />
                          <Typography variant="body2" sx={{ fontWeight: 600, ml: 1 }}>
                            {formatCurrency(lineTotal)}
                          </Typography>
                        </ListItem>
                      );
                    })}
                  </List>
                </Stack>

                <Divider />

                <Stack spacing={0.5}>
                  <SummaryRow label="Subtotal" value={formatCurrency(order.subtotal)} />
                  {order.discount > 0 && (
                    <SummaryRow
                      label="Discount"
                      value={`-${formatCurrency(order.discount)}`}
                      emphasize
                    />
                  )}
                  <SummaryRow label="Tax" value={formatCurrency(order.tax)} />
                  <Divider />
                  <SummaryRow label="Total" value={formatCurrency(order.total)} strong />
                </Stack>

                {/* Full-width Reorder button when expanded */}
                <Button
                  fullWidth
                  variant="contained"
                  size="small"
                  onClick={() => onReorder(order.id)}
                  startIcon={<RefreshIcon />}
                  sx={{ borderRadius: 2, mt: 0.5 }}
                >
                  Reorder items
                </Button>
              </Stack>
            </Collapse>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

function MobileOrdersList({
  orders,
  onReorder,
}: {
  orders: Order[];
  onReorder: (id: string) => void;
}) {
  return (
    <Stack spacing={1.25}>
      {orders.map((o) => (
        <MobileOrderCard key={o.id} order={o} onReorder={onReorder} />
      ))}
    </Stack>
  );
}

// Desktop Component
function OrderRow({
  order,
  onReorder,
  downloadInvoice,
  downloadingOrderId,
}: {
  order: Order;
  onReorder: (orderId: string) => void;
  downloadInvoice: (orderId: string) => Promise<void> | void;
  downloadingOrderId: string | null;
}) {
  const [open, setOpen] = useState(false);

  const formatCurrency = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getPaymentLabel = () => {
    const netDays = order.customer?.netDays;
    if (typeof netDays === "number") {
      return netDays === 0 ? "COD" : `Net ${netDays}`;
    }
    return order.paymentMethod || "COD";
  };

  const orderRowInvoiceTooltip = order.officialInvoiceUrl
    ? "Download official invoice"
    : "Invoice not available yet";

  return (
    <>
      <TableRow sx={{ "& > *": { borderBottom: "unset" } }}>
        <TableCell>
          <IconButton aria-label="expand row" size="small" onClick={() => setOpen(!open)}>
            {open ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </IconButton>
        </TableCell>
        <TableCell component="th" scope="row">
          <Typography variant="body2" sx={{ fontFamily: "monospace" }}>
            {order.id.slice(0, 8)}...
          </Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2">{formatDate(order.createdAt)}</Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2">{order.user?.name ?? "—"}</Typography>
        </TableCell>
        <TableCell>
          <OrderStatusChip status={order.status} />
        </TableCell>
        <TableCell align="right">
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {formatCurrency(order.total)}
          </Typography>
        </TableCell>
        <TableCell align="right">
          <Typography variant="body2" color="text.secondary">
            {order.items.length} items
          </Typography>
        </TableCell>
        <TableCell align="right">
          <Button
            size="small"
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={(e) => {
              e.stopPropagation();
              onReorder(order.id);
            }}
          >
            Reorder items
          </Button>
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={8}>
          <Collapse in={open} timeout="auto" unmountOnExit>
            <Box sx={{ margin: 2 }}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    Order Details
                  </Typography>
                  <Stack direction="row" spacing={2} sx={{ mb: 1 }}>
                    <Chip
                      icon={<ShippingIcon fontSize="small" />}
                      label={getPaymentLabel()}
                      size="small"
                      variant="outlined"
                    />
                    <Typography variant="body2" color="text.secondary">
                      Contact: {order.contactName} | {order.contactPhone}
                    </Typography>
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Placed by: {order.user?.name ?? "—"}
                  </Typography>
                  {order.notes && (
                    <Typography variant="body2" color="text.secondary">
                      Notes: {order.notes}
                    </Typography>
                  )}
                  <Box sx={{ mt: 1 }}>
                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      <Button
                        variant="text"
                        size="small"
                        startIcon={<DownloadIcon />}
                        disabled={downloadingOrderId === order.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          downloadInvoice(order.id);
                        }}
                        sx={{ textTransform: "none" }}
                      >
                        Download summary
                      </Button>
                      <Tooltip title={orderRowInvoiceTooltip} arrow>
                        <span style={{ display: "inline-flex" }}>
                          <Button
                            variant="text"
                            size="small"
                            startIcon={<ReceiptIcon fontSize="small" />}
                            component="a"
                            href={order.officialInvoiceUrl ?? undefined}
                            target="_blank"
                            rel="noreferrer"
                            disabled={!order.officialInvoiceUrl}
                            sx={{ textTransform: "none" }}
                          >
                            Invoice
                          </Button>
                        </span>
                      </Tooltip>
                    </Stack>
                  </Box>
                </Box>

                <Divider />

                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    Items
                  </Typography>
                  <List dense disablePadding>
                    {order.items.map((item) => {
                      const name = item.product?.desc_en || item.name_en;
                      const lineTotal = item.unitPrice * item.qty;
                      return (
                        <ListItem
                          key={item.id}
                          disableGutters
                          sx={{
                            py: 0.75,
                            borderBottom: "1px solid",
                            borderColor: "divider",
                            "&:last-child": { borderBottom: "none" },
                          }}
                        >
                          <ListItemText
                            primaryTypographyProps={{ variant: "body2", sx: { fontWeight: 600 } }}
                            secondaryTypographyProps={{
                              variant: "body2",
                              color: "text.secondary",
                            }}
                            primary={name}
                            secondary={`${item.sku} · qty ${item.qty} · ${formatCurrency(item.unitPrice)} ea`}
                          />
                          <Typography variant="body2" sx={{ fontWeight: 600, ml: 2 }}>
                            {formatCurrency(lineTotal)}
                          </Typography>
                        </ListItem>
                      );
                    })}
                  </List>
                </Box>

                <Divider />

                <Box>
                  <Stack spacing={0.5}>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2">Subtotal:</Typography>
                      <Typography variant="body2">{formatCurrency(order.subtotal)}</Typography>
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
                      <Typography variant="body2">{formatCurrency(order.tax)}</Typography>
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
    </>
  );
}

function DesktopOrdersTable({
  orders,
  onReorder,
  downloadInvoice,
  downloadingOrderId,
}: {
  orders: Order[];
  onReorder: (orderId: string) => void;
  downloadInvoice: (orderId: string) => Promise<void> | void;
  downloadingOrderId: string | null;
}) {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table>
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: 50 }} />
            <TableCell>Order ID</TableCell>
            <TableCell>Date</TableCell>
            <TableCell>Placed by</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Total</TableCell>
            <TableCell align="right">Items</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {orders.map((order) => (
            <OrderRow
              key={order.id}
              order={order}
              onReorder={onReorder}
              downloadInvoice={downloadInvoice}
              downloadingOrderId={downloadingOrderId}
            />
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default function OrdersClient() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [reorderDialogOpen, setReorderDialogOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [filterMenuAnchor, setFilterMenuAnchor] = useState<null | HTMLElement>(null);
  const [downloadingOrderId, setDownloadingOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (isGuest) return;
    fetchOrders(statusFilter);
  }, [statusFilter, isGuest]);

  const fetchOrders = async (status: string) => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (status !== "all") {
        params.set("status", status);
      }

      const response = await fetch(`/api/orders?${params.toString()}`);
      if (response.status === 401) {
        setIsGuest(true);
        setOrders([]);
        return;
      }
      if (!response.ok) {
        const maybeJson = await response.json().catch(() => null);
        const message =
          (maybeJson && typeof maybeJson?.error === "string" && maybeJson.error) ||
          "Failed to load orders";
        throw new Error(message);
      }

      const data = await response.json();
      setOrders(data.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: string) => {
    setStatusFilter(newValue);
  };

  const handleFilterClick = (event: React.MouseEvent<HTMLElement>) => {
    setFilterMenuAnchor(event.currentTarget);
  };

  const handleFilterClose = () => {
    setFilterMenuAnchor(null);
  };

  const handleFilterSelect = (status: string) => {
    setStatusFilter(status);
    setFilterMenuAnchor(null);
  };

  const handleReorder = (orderId: string) => {
    setSelectedOrderId(orderId);
    setReorderDialogOpen(true);
  };

  const handleCloseReorderDialog = () => {
    setReorderDialogOpen(false);
    setSelectedOrderId(null);
  };

  const downloadInvoice = async (orderId: string) => {
    setError(null);
    setDownloadingOrderId(orderId);

    try {
      const response = await fetch(`/api/orders/${orderId}/order_summary`, {
        cache: "no-store",
      });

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
      setError(err instanceof Error ? err.message : "Unable to download invoice.");
    } finally {
      setDownloadingOrderId(null);
    }
  };

  const getStatusIcon = (status: string) => {
    const iconMap: Record<string, React.ReactNode> = {
      all: <ReceiptIcon fontSize="small" />,
      pending: <ScheduleIcon fontSize="small" />,
      confirmed: <ReceiptIcon fontSize="small" />,
      fulfilled: <CheckCircleIcon fontSize="small" />,
      canceled: <CancelIcon fontSize="small" />,
    };
    return iconMap[status] || iconMap.all;
  };

  const getStatusLabel = (status: string) => {
    const labelMap: Record<string, string> = {
      all: "All",
      pending: "Pending",
      confirmed: "Confirmed",
      fulfilled: "Fulfilled",
      canceled: "Canceled",
    };
    return labelMap[status] || "All";
  };

  if (isGuest) {
    return (
      <Box sx={{ p: { xs: 0, sm: 2 } }}>
        <OrdersGuestState />
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 0, sm: 2 } }}>
      <Box sx={{ mb: { xs: 2, sm: 3 }, display: "flex", alignItems: "center", gap: 2 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, flex: 1 }}>
          Orders
        </Typography>

        {/* Mobile: Filter button */}
        {isMobile && (
          <Button
            variant="outlined"
            startIcon={<FilterListIcon />}
            endIcon={<ExpandMoreIcon />}
            onClick={handleFilterClick}
            sx={{ borderRadius: 2 }}
          >
            {getStatusLabel(statusFilter)}
          </Button>
        )}
      </Box>

      {/* Mobile: Filter menu */}
      <Menu
        anchorEl={filterMenuAnchor}
        open={Boolean(filterMenuAnchor)}
        onClose={handleFilterClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        {["all", "pending", "confirmed", "fulfilled", "canceled"].map((status) => (
          <MenuItem
            key={status}
            selected={statusFilter === status}
            onClick={() => handleFilterSelect(status)}
          >
            <ListItemIcon>{getStatusIcon(status)}</ListItemIcon>
            {getStatusLabel(status)}
          </MenuItem>
        ))}
      </Menu>

      {/* Desktop: Tabs */}
      {!isMobile && (
        <Card variant="outlined" sx={{ mb: 3 }}>
          <CardContent sx={{ "&:last-child": { pb: 2 } }}>
            <Tabs value={statusFilter} onChange={handleTabChange} variant="scrollable" scrollButtons="auto">
              <Tab label="All" value="all" />
              <Tab label="Pending" value="pending" />
              <Tab label="Confirmed" value="confirmed" />
              <Tab label="Fulfilled" value="fulfilled" />
              <Tab label="Canceled" value="canceled" />
            </Tabs>
          </CardContent>
        </Card>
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
            <Box sx={{ py: 8, textAlign: "center" }}>
              <ReceiptIcon sx={{ fontSize: 64, color: "text.disabled", mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No orders found
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                {statusFilter === "all" ? "You haven't placed any orders yet." : `No ${statusFilter} orders found.`}
              </Typography>
              <Button variant="contained" href="/catalog">
                Browse Catalog
              </Button>
            </Box>
          </CardContent>
        </Card>
      )}

      {!loading && !error && orders.length > 0 && (isMobile ? (
        <MobileOrdersList orders={orders} onReorder={handleReorder} />
      ) : (
        <DesktopOrdersTable
          orders={orders}
          onReorder={handleReorder}
          downloadInvoice={downloadInvoice}
          downloadingOrderId={downloadingOrderId}
        />
      ))}

      {/* Reorder Dialog */}
      {selectedOrderId && (
        <ReorderDialog open={reorderDialogOpen} onClose={handleCloseReorderDialog} orderId={selectedOrderId} />
      )}
    </Box>
  );
}
