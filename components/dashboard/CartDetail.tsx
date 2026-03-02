"use client";

import * as React from "react";
import {
  Avatar,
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
  Tooltip,
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import type { CartStatus, OrderStatus } from "@/lib/shared/enums";
import { CartSummary } from "@/lib/cart/summary";

export interface CartDetailItem {
  id: string;
  itemNumber: string;
  qty: number;
  unitPriceSnapshotCents: number | null;
  itemDescriptionSnapshot: string | null;
  uomSnapshot: string | null;
  product: {
    item_number: string;
    item_description: string | null;
    thumb_url: string | null;
    inventory_qty: number | null;
  };
}

export interface CartDetailCustomer {
  name: string | null;
  name1: string | null;
  name2: string | null;
  kw_customer_id: number | null;
  telephone: string | null;
  contactEmail: string | null;
  territory: string | null;
  salesperson: string | null;
}

export interface CartDetailUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface CartDetailPayload {
  id: string;
  status: CartStatus;
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  promoCode: string | null;
  promoDiscountCents: number;
  order: {
    id: string;
    status: OrderStatus;
  } | null;
  customer: CartDetailCustomer;
  user: CartDetailUser;
  items: CartDetailItem[];
  summary: CartSummary;
}

const cartStatusColor: Record<CartStatus, "success" | "warning" | "default"> = {
  ACTIVE: "success",
  ABANDONED: "warning",
  CONVERTED: "default",
};

const orderStatusColor: Record<OrderStatus, "info" | "success" | "warning" | "default"> = {
  PENDING: "warning",
  CONFIRMED: "info",
  FULFILLED: "success",
  CANCELED: "default",
};

function formatCurrency(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

const detailCopyTimeout = 2200;

export default function CartDetail({ cart }: { cart: CartDetailPayload }) {
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const flashFeedback = (message: string) => {
    setFeedback(message);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => setFeedback(null), detailCopyTimeout);
  };

  const handleCopyText = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      flashFeedback(message);
    } catch (error) {
      console.error("Copy failed", error);
      flashFeedback("Copy failed");
    }
  };

  const handleCopyItemList = () => {
    const lines = cart.items.map((item) => {
      const displayName = item.itemDescriptionSnapshot || item.product.item_description || "Unnamed item";
      return `${item.itemNumber}  x${item.qty}  ${displayName}`;
    });
    handleCopyText(lines.join("\n"), "Item list copied");
  };

  const handleExportCsv = () => {
    const rows = [
      ["item_number", "qty", "name"],
      ...cart.items.map((item) => [
        item.itemNumber,
        item.qty.toString(),
        `"${(item.itemDescriptionSnapshot || item.product.item_description || "").replace(/"/g, '""')}"`,
      ]),
    ];
    const csv = rows.map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cart-${cart.id}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    flashFeedback("CSV exported");
  };

  const handleCopyCartId = () => {
    handleCopyText(cart.id, "Cart ID copied");
  };

  const handleCopySessionId = () => {
    handleCopyText(cart.sessionId, "Session ID copied");
  };

  const summarySubtotal = cart.summary.subtotalCents ?? cart.summary.partialSubtotalCents;
  const subtotalLabel = cart.summary.pricingComplete ? "Subtotal" : "Estimated subtotal";
  const totalCents =
    summarySubtotal != null ? summarySubtotal - (cart.promoDiscountCents ?? 0) : null;

  const hasOosItems = cart.items.some(
    (item) => item.product.inventory_qty !== null && item.product.inventory_qty <= 0
  );
  const pricingIncomplete = !cart.summary.pricingComplete;

  const customerName =
    cart.customer.name1 || cart.customer.name2 || cart.customer.name || "Unnamed customer";

  return (
    <Box sx={{ p: { xs: 1, md: 0 } }}>
      <Stack spacing={2}>
        <Card variant="outlined">
          <CardContent>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={2}>
              <Stack spacing={0.5}>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  Cart {cart.id.slice(0, 8)}
                </Typography>
                <Chip
                  label={cart.status}
                  color={cartStatusColor[cart.status]}
                  size="small"
                  sx={{ width: "fit-content" }}
                />
              </Stack>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                <Button
                  startIcon={<ContentCopyIcon />}
                  size="small"
                  variant="outlined"
                  onClick={handleCopyItemList}
                >
                  Copy item list
                </Button>
                <Button
                  startIcon={<FileDownloadIcon />}
                  size="small"
                  variant="outlined"
                  onClick={handleExportCsv}
                >
                  Export CSV
                </Button>
                <Button
                  startIcon={<ContentCopyIcon />}
                  size="small"
                  variant="outlined"
                  onClick={handleCopyCartId}
                >
                  Copy cart ID
                </Button>
                <Button
                  startIcon={<ContentCopyIcon />}
                  size="small"
                  variant="outlined"
                  onClick={handleCopySessionId}
                >
                  Copy session ID
                </Button>
              </Stack>
            </Stack>
            {feedback && (
              <Typography variant="caption" color="success.main" sx={{ mt: 1 }}>
                {feedback}
              </Typography>
            )}
            <Divider sx={{ my: 2 }} />
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={2}
              alignItems="flex-start"
            >
              <Box sx={{ flex: 1 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Cart
                </Typography>
                <Stack spacing={0.75} sx={{ mt: 0.5 }}>
                  <Typography variant="body2">Session: {cart.sessionId}</Typography>
                  <Typography variant="body2">
                    Created: {new Date(cart.createdAt).toLocaleString()}
                  </Typography>
                  <Typography variant="body2">
                    Last activity: {new Date(cart.updatedAt).toLocaleString()}
                  </Typography>
                  <Typography variant="body2">
                    Promo code: {cart.promoCode ?? "—"}
                  </Typography>
                  <Typography variant="body2">
                    Promo discount: {formatCurrency(cart.promoDiscountCents ?? 0)}
                  </Typography>
                  {cart.order && (
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="body2">Order:</Typography>
                      <Typography variant="body2" sx={{ fontFamily: "monospace" }}>
                        {cart.order.id.slice(0, 8)}
                      </Typography>
                      <Chip
                        label={cart.order.status}
                        size="small"
                        color={orderStatusColor[cart.order.status]}
                      />
                    </Stack>
                  )}
                </Stack>
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Customer
                </Typography>
                <Stack spacing={0.75} sx={{ mt: 0.5 }}>
                  <Typography variant="body2">{customerName}</Typography>
                  {cart.customer.kw_customer_id && (
                    <Typography variant="body2">KW#{cart.customer.kw_customer_id}</Typography>
                  )}
                  <Typography variant="body2">
                    Phone: {cart.customer.telephone || "—"}
                  </Typography>
                  <Typography variant="body2">
                    Email: {cart.customer.contactEmail || "—"}
                  </Typography>
                  <Typography variant="body2">
                    Territory: {cart.customer.territory || "—"}
                  </Typography>
                  <Typography variant="body2">
                    Salesperson: {cart.customer.salesperson || "—"}
                  </Typography>
                </Stack>
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  User
                </Typography>
                <Stack spacing={0.75} sx={{ mt: 0.5 }}>
                  <Typography variant="body2">{cart.user.name}</Typography>
                  <Typography variant="body2">{cart.user.email}</Typography>
                  <Chip label={cart.user.role} size="small" variant="outlined" />
                </Stack>
              </Box>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined">
          <CardContent>
            <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>
              Line items
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Item</TableCell>
                  <TableCell>Qty</TableCell>
                  <TableCell>Unit price</TableCell>
                  <TableCell>Total</TableCell>
                  <TableCell>On hand</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {cart.items.map((item) => {
                  const displayName =
                    item.itemDescriptionSnapshot ||
                    item.product.item_description ||
                    "Unknown item";
                  const unitPrice =
                    item.unitPriceSnapshotCents != null
                      ? formatCurrency(item.unitPriceSnapshotCents)
                      : "—";
                  const lineTotal =
                    item.unitPriceSnapshotCents != null
                      ? formatCurrency(item.unitPriceSnapshotCents * item.qty)
                      : "—";
                  const inventoryLabel =
                    item.product.inventory_qty === null
                      ? "Unknown"
                      : `${item.product.inventory_qty}`;
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Avatar
                            src={item.product.thumb_url ?? undefined}
                            variant="rounded"
                            sx={{ width: 40, height: 40 }}
                          />
                          <Stack spacing={0.25}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {item.itemNumber}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {displayName}
                            </Typography>
                            {item.uomSnapshot && (
                              <Typography variant="caption" color="text.secondary">
                                {item.uomSnapshot}
                              </Typography>
                            )}
                          </Stack>
                        </Stack>
                      </TableCell>
                      <TableCell>{item.qty}</TableCell>
                      <TableCell>{unitPrice}</TableCell>
                      <TableCell>{lineTotal}</TableCell>
                      <TableCell>
                        <Tooltip title="Inventory quantity">
                          <Typography variant="body2">{inventoryLabel}</Typography>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card variant="outlined">
          <CardContent>
            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2">{subtotalLabel}</Typography>
                <Typography variant="body2">
                  {summarySubtotal != null ? formatCurrency(summarySubtotal) : "—"}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2">Promo discount</Typography>
                <Typography variant="body2" color="success.main">
                  -{formatCurrency(cart.promoDiscountCents ?? 0)}
                </Typography>
              </Stack>
              <Divider />
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Estimated total
                </Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  {totalCents != null ? formatCurrency(totalCents) : "—"}
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {hasOosItems && <Chip label="OOS / low stock items" color="error" size="small" />}
                {pricingIncomplete && <Chip label="Pricing incomplete" color="warning" size="small" />}
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}
