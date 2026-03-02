"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Popover,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  Tooltip,
} from "@mui/material";
import {
  Refresh as RefreshIcon,
  PlayArrow as RecomputeIcon,
  PeopleAlt as PeopleIcon,
} from "@mui/icons-material";

const URGENT_DAYS_THRESHOLD = 14;

type TopCustomer = {
  customerId: string;
  name: string | null;
  name1: string | null;
  name2: string | null;
  kwCustomerId: number | null;
  qty90d: number;
  share: number | null;
  lastOrderedAt: string | null;
  ordersCount: number;
};

type InventorySnapshot = {
  productId: string;
  onHandQty: number;
  avgDailySales: number;
  avgDailySalesSource: string;
  daysRemaining: number | null;
  stockoutAt: string | null;
  unitsSold30d: number;
  unitsSold60d: number;
  unitsSold90d: number;
  lastSoldAt: string | null;
  deadStockFlag: boolean;
  slowMoverFlag: boolean;
  topCustomers90dJson: unknown;
  generatedAt: string;
  product: {
    item_number: string;
    item_description: string;
    category_num: string | null;
    brand_en: string | null;
  };
};

type InventorySnapshotView = InventorySnapshot & {
  topCustomers: TopCustomer[];
};

const SOURCE_LABELS: Record<string, string> = {
  MANUAL_OVERRIDE: "Manual override",
  SHRUNK_EMPIRICAL_90D: "Empirical 90d + shrinkage",
  COLD_START_CATEGORY_PRIOR: "Category prior",
  COLD_START_GLOBAL_PRIOR: "Global prior",
  COLD_START_GLOBAL_FALLBACK: "Fallback prior",
};

function formatNumber(value: number, digits = 2) {
  return Number.isFinite(value) ? value.toFixed(digits) : "-";
}

function formatDate(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function formatCustomerName(customer: TopCustomer) {
  const fallback = customer.kwCustomerId
    ? `KW#${customer.kwCustomerId}`
    : customer.customerId.slice(0, 8);

  if (customer.name) return customer.name;

  const composed = [customer.name1, customer.name2]
    .filter(Boolean)
    .join(" ")
    .trim();

  return composed || fallback;
}

function getConfidence(snapshot: InventorySnapshotView) {
  if (snapshot.avgDailySalesSource === "MANUAL_OVERRIDE") {
    return { label: "High", color: "success" as const };
  }
  if (snapshot.avgDailySalesSource === "SHRUNK_EMPIRICAL_90D") {
    return snapshot.unitsSold90d >= 50
      ? { label: "High", color: "success" as const }
      : { label: "Medium", color: "warning" as const };
  }
  return { label: "Low", color: "default" as const };
}

export default function InventoryHealthClient() {
  const [snapshots, setSnapshots] = useState<InventorySnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recomputing, setRecomputing] = useState(false);
  const [popoverAnchor, setPopoverAnchor] = useState<HTMLElement | null>(null);
  const [popoverCustomers, setPopoverCustomers] = useState<TopCustomer[]>([]);
  const [popoverTitle, setPopoverTitle] = useState<string>("");

  const fetchSnapshots = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/inventory-health");
      if (!response.ok) {
        throw new Error("Failed to load inventory health");
      }
      const data = await response.json();
      setSnapshots(data.snapshots ?? []);
    } catch (err) {
      console.error("Inventory health fetch failed:", err);
      setError("Failed to load inventory health snapshot.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSnapshots();
  }, [fetchSnapshots]);

  const viewRows: InventorySnapshotView[] = useMemo(() => {
    return snapshots.map((snapshot) => ({
      ...snapshot,
      topCustomers: Array.isArray(snapshot.topCustomers90dJson)
        ? (snapshot.topCustomers90dJson as TopCustomer[])
        : [],
    }));
  }, [snapshots]);

  const generatedAt = useMemo(() => {
    if (viewRows.length === 0) return null;
    const latest = Math.max(
      ...viewRows.map((row) => new Date(row.generatedAt).getTime())
    );
    return Number.isNaN(latest) ? null : new Date(latest);
  }, [viewRows]);

  const urgentRows = useMemo(() => {
    return viewRows
      .filter(
        (row) =>
          row.onHandQty <= 0 ||
          (row.daysRemaining !== null && row.daysRemaining <= URGENT_DAYS_THRESHOLD)
      )
      .sort((a, b) => {
        const aRank = a.onHandQty <= 0 ? -1 : a.daysRemaining ?? 99999;
        const bRank = b.onHandQty <= 0 ? -1 : b.daysRemaining ?? 99999;
        return aRank - bRank;
      });
  }, [viewRows]);

  const slowRows = useMemo(() => {
    return viewRows
      .filter((row) => row.deadStockFlag || row.slowMoverFlag)
      .sort((a, b) => {
        if (a.deadStockFlag !== b.deadStockFlag) {
          return a.deadStockFlag ? -1 : 1;
        }
        const aDays = a.daysRemaining ?? 0;
        const bDays = b.daysRemaining ?? 0;
        return bDays - aDays;
      });
  }, [viewRows]);

  const handleRecompute = async () => {
    setRecomputing(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/inventory-health/recompute", {
        method: "POST",
      });
      if (!response.ok) {
        throw new Error("Failed to recompute inventory health");
      }
      await fetchSnapshots();
    } catch (err) {
      console.error("Inventory health recompute failed:", err);
      setError("Failed to recompute inventory health snapshot.");
    } finally {
      setRecomputing(false);
    }
  };

  const handlePopoverOpen = (
    event: React.MouseEvent<HTMLElement>,
    row: InventorySnapshotView
  ) => {
    setPopoverAnchor(event.currentTarget);
    setPopoverCustomers(row.topCustomers);
    setPopoverTitle(`${row.productId} top customers`);
  };

  const handlePopoverClose = () => {
    setPopoverAnchor(null);
    setPopoverCustomers([]);
    setPopoverTitle("");
  };

  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", md: "center" }}
          >
            <Box>
              <Typography variant="h6">Snapshot status</Typography>
              <Typography variant="body2" color="text.secondary">
                {generatedAt
                  ? `Last computed ${generatedAt.toLocaleString()}`
                  : "No snapshot generated yet."}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1}>
              <Button
                variant="outlined"
                startIcon={<RefreshIcon fontSize="small" />}
                onClick={fetchSnapshots}
                disabled={loading}
              >
                Refresh
              </Button>
              <Button
                variant="contained"
                startIcon={
                  recomputing ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <RecomputeIcon fontSize="small" />
                  )
                }
                onClick={handleRecompute}
                disabled={recomputing}
              >
                Recompute snapshot
              </Button>
            </Stack>
          </Stack>
          <Divider sx={{ my: 2 }} />
          <Stack direction="row" spacing={2} flexWrap="wrap">
            <Chip
              label={`Urgent SKUs: ${urgentRows.length}`}
              color="error"
              variant="outlined"
            />
            <Chip
              label={`Slow/dead movers: ${slowRows.length}`}
              color="warning"
              variant="outlined"
            />
            <Chip label="Data window: 30d / 60d / 90d" variant="outlined" />
            <Chip
              label={`Urgent threshold: ${URGENT_DAYS_THRESHOLD}d`}
              variant="outlined"
            />
          </Stack>
        </CardContent>
      </Card>

      {error && <Alert severity="error">{error}</Alert>}

      {loading ? (
        <Stack alignItems="center" padding={4}>
          <CircularProgress />
        </Stack>
      ) : (
        <>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Urgent stockouts
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                SKUs projected to stock out within {URGENT_DAYS_THRESHOLD} days or already at zero.
              </Typography>
              <Box sx={{ overflowX: "auto" }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>SKU</TableCell>
                      <TableCell>Description</TableCell>
                      <TableCell>On hand</TableCell>
                      <TableCell>Avg daily sales</TableCell>
                      <TableCell>Days remaining</TableCell>
                      <TableCell>Stockout at</TableCell>
                      <TableCell>Units 90d</TableCell>
                      <TableCell>Source</TableCell>
                      <TableCell>Confidence</TableCell>
                      <TableCell>Customers</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {urgentRows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10}>
                          <Typography variant="body2" color="text.secondary">
                            No urgent stockouts detected.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      urgentRows.map((row) => {
                        const confidence = getConfidence(row);
                        return (
                          <TableRow key={row.productId} hover>
                            <TableCell>{row.productId}</TableCell>
                            <TableCell>
                              <Typography variant="body2" fontWeight={600}>
                                {row.product.item_description}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {row.product.category_num ?? "Uncategorized"}
                              </Typography>
                            </TableCell>
                            <TableCell>{row.onHandQty}</TableCell>
                            <TableCell>{formatNumber(row.avgDailySales, 3)}</TableCell>
                            <TableCell>
                              {row.daysRemaining === null
                                ? "-"
                                : formatNumber(row.daysRemaining, 1)}
                            </TableCell>
                            <TableCell>{formatDate(row.stockoutAt)}</TableCell>
                            <TableCell>{row.unitsSold90d}</TableCell>
                            <TableCell>
                              {SOURCE_LABELS[row.avgDailySalesSource] ??
                                row.avgDailySalesSource}
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={confidence.label}
                                color={confidence.color}
                                size="small"
                              />
                            </TableCell>
                            <TableCell>
                              <Tooltip title="View top customers">
                                <span>
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    startIcon={<PeopleIcon fontSize="inherit" />}
                                    disabled={row.topCustomers.length === 0}
                                    onClick={(event) => handlePopoverOpen(event, row)}
                                  >
                                    Top customers
                                  </Button>
                                </span>
                              </Tooltip>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </Box>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Slow and dead movers
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Dead stock (no 60d sales) or slow movers with &gt; 90 days remaining.
              </Typography>
              <Box sx={{ overflowX: "auto" }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>SKU</TableCell>
                      <TableCell>Description</TableCell>
                      <TableCell>On hand</TableCell>
                      <TableCell>Units 60d</TableCell>
                      <TableCell>Units 90d</TableCell>
                      <TableCell>Avg daily sales</TableCell>
                      <TableCell>Days remaining</TableCell>
                      <TableCell>Flags</TableCell>
                      <TableCell>Customers</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {slowRows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9}>
                          <Typography variant="body2" color="text.secondary">
                            No slow or dead movers detected.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      slowRows.map((row) => (
                        <TableRow key={row.productId} hover>
                          <TableCell>{row.productId}</TableCell>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>
                              {row.product.item_description}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {row.product.category_num ?? "Uncategorized"}
                            </Typography>
                          </TableCell>
                          <TableCell>{row.onHandQty}</TableCell>
                          <TableCell>{row.unitsSold60d}</TableCell>
                          <TableCell>{row.unitsSold90d}</TableCell>
                          <TableCell>{formatNumber(row.avgDailySales, 3)}</TableCell>
                          <TableCell>
                            {row.daysRemaining === null
                              ? "-"
                              : formatNumber(row.daysRemaining, 1)}
                          </TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={1}>
                              {row.deadStockFlag && (
                                <Chip label="Dead" color="error" size="small" />
                              )}
                              {row.slowMoverFlag && (
                                <Chip label="Slow" color="warning" size="small" />
                              )}
                            </Stack>
                          </TableCell>
                          <TableCell>
                            <Tooltip title="View top customers">
                              <span>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  startIcon={<PeopleIcon fontSize="inherit" />}
                                  disabled={row.topCustomers.length === 0}
                                  onClick={(event) => handlePopoverOpen(event, row)}
                                >
                                  Top customers
                                </Button>
                              </span>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </Box>
            </CardContent>
          </Card>
        </>
      )}

      <Popover
        open={Boolean(popoverAnchor)}
        anchorEl={popoverAnchor}
        onClose={handlePopoverClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      >
        <Box sx={{ p: 2, minWidth: 280 }}>
          <Typography variant="subtitle1" gutterBottom>
            {popoverTitle}
          </Typography>
          {popoverCustomers.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No recent online orders for this SKU.
            </Typography>
          ) : (
            <Stack spacing={1}>
              {popoverCustomers.map((customer) => (
                <Box key={customer.customerId}>
                  <Typography variant="body2" fontWeight={600}>
                    {formatCustomerName(customer)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Qty: {customer.qty90d} • Share:{" "}
                    {customer.share === null
                      ? "-"
                      : `${formatNumber(customer.share * 100, 1)}%`}
                    {customer.lastOrderedAt
                      ? ` • Last order ${formatDate(customer.lastOrderedAt)}`
                      : ""}
                  </Typography>
                </Box>
              ))}
            </Stack>
          )}
        </Box>
      </Popover>
    </Stack>
  );
}
