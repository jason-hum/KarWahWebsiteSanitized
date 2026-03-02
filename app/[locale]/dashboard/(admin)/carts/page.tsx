"use client";

import * as React from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Alert,
  Select,
  SelectChangeEvent,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Tooltip,
  CircularProgress,
  InputLabel,
} from "@mui/material";
import { Search as SearchIcon, Refresh as RefreshIcon } from "@mui/icons-material";
import { useRouter } from "@/i18n/navigation";
import type { CartStatus } from "@/lib/shared/enums";

const PAGE_SIZE = 25;

type RangeOption = "24h" | "7d" | "30d" | "all";

interface CartSummary {
  distinctItems: number;
  totalQty: number;
  subtotalCents: number | null;
  partialSubtotalCents: number | null;
  pricingComplete: boolean;
}

interface CartListItem {
  id: string;
  status: CartStatus;
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  customer: {
    name: string | null;
    name1: string | null;
    name2: string | null;
    kw_customer_id: number | null;
  };
  user: {
    name: string;
    email: string;
    role: string;
  };
  order: {
    id: string;
    status: string;
  } | null;
  summary: CartSummary;
}

const statusColorMap: Record<CartStatus, "success" | "warning" | "default"> = {
  ACTIVE: "success",
  ABANDONED: "warning",
  CONVERTED: "default",
};

const orderStatusColorMap: Record<string, "info" | "success" | "warning" | "default"> = {
  PENDING: "warning",
  CONFIRMED: "info",
  FULFILLED: "success",
  CANCELED: "default",
};

function formatCurrency(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

function formatRelativeTime(dateString: string) {
  const now = Date.now();
  const target = new Date(dateString).getTime();
  const diffSeconds = Math.round((now - target) / 1000);
  if (diffSeconds < 60) {
    return "Just now";
  }

  const intervals = [
    { label: "year", seconds: 31536000 },
    { label: "month", seconds: 2592000 },
    { label: "day", seconds: 86400 },
    { label: "hour", seconds: 3600 },
    { label: "minute", seconds: 60 },
  ];

  for (const { label, seconds } of intervals) {
    const value = Math.floor(diffSeconds / seconds);
    if (value >= 1) {
      return `${value} ${label}${value > 1 ? "s" : ""} ago`;
    }
  }

  return "Just now";
}

export default function AdminCartsPage() {
  const router = useRouter();
  const [carts, setCarts] = React.useState<CartListItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(0);
  const [statusFilter, setStatusFilter] = React.useState<"all" | CartStatus>("all");
  const [rangeFilter, setRangeFilter] = React.useState<RangeOption>("7d");
  const [nonEmptyOnly, setNonEmptyOnly] = React.useState(true);
  const [searchInput, setSearchInput] = React.useState("");
  const [searchTerm, setSearchTerm] = React.useState("");

  const offset = page * PAGE_SIZE;

  const fetchCarts = React.useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        limit: PAGE_SIZE.toString(),
        offset: offset.toString(),
      });

      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }

      if (rangeFilter !== "all") {
        params.set("range", rangeFilter);
      }

      if (!nonEmptyOnly) {
        params.set("nonEmptyOnly", "false");
      }

      if (searchTerm) {
        params.set("q", searchTerm);
      }

      const response = await fetch(`/api/admin/carts?${params.toString()}`);
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || "Failed to load carts");
      }

      setCarts(payload.carts);
      setTotal(payload.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load carts");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, rangeFilter, nonEmptyOnly, searchTerm, offset]);

  React.useEffect(() => {
    fetchCarts();
  }, [fetchCarts]);

  const handleSearchSubmit = () => {
    setSearchTerm(searchInput.trim());
    setPage(0);
  };

  const handleStatusChange = (event: SelectChangeEvent<"all" | CartStatus>) => {
    setStatusFilter(event.target.value as "all" | CartStatus);
    setPage(0);
  };

  const handleRangeChange = (event: SelectChangeEvent<RangeOption>) => {
    setRangeFilter(event.target.value as RangeOption);
    setPage(0);
  };

  const handleToggleNonEmpty = (event: React.ChangeEvent<HTMLInputElement>) => {
    setNonEmptyOnly(event.target.checked);
    setPage(0);
  };

  const handleRowNavigation = (id: string) => {
    router.push(`/dashboard/carts/${id}`);
  };

  const handleRowKeyDown = (event: React.KeyboardEvent<HTMLTableRowElement>, id: string) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleRowNavigation(id);
    }
  };

  const startIndex = total === 0 ? 0 : offset + 1;
  const endIndex = Math.min(offset + carts.length, total);
  const hasMore = offset + carts.length < total;

  const renderSubtotal = (summary: CartSummary) => {
    if (summary.pricingComplete && summary.subtotalCents !== null) {
      return formatCurrency(summary.subtotalCents);
    }

    if (summary.partialSubtotalCents !== null) {
      return `~${formatCurrency(summary.partialSubtotalCents)}`;
    }

    return "—";
  };

  const renderOrderInfo = (order: CartListItem["order"]) => {
    if (!order) {
      return <Typography variant="body2">—</Typography>;
    }
    return (
      <Stack spacing={0.5}>
        <Typography variant="body2" sx={{ fontFamily: "monospace" }}>
          {order.id.slice(0, 8)}
        </Typography>
        <Chip
          size="small"
          label={order.status}
          color={orderStatusColorMap[order.status] ?? "default"}
          sx={{ width: "fit-content" }}
        />
      </Stack>
    );
  };

  const handleClearSearch = () => {
    if (searchInput) {
      setSearchInput("");
      setSearchTerm("");
      setPage(0);
    }
  };

  return (
    <Box sx={{ p: { xs: 1, md: 0 } }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2, flexWrap: "wrap", gap: 1 }}>
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Carts
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" size="small" startIcon={<RefreshIcon />} onClick={fetchCarts}>
            Refresh
          </Button>
        </Stack>
      </Stack>

      <Card variant="outlined" sx={{ mb: 2 }}>
        <CardContent>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            alignItems="flex-end"
            justifyContent="space-between"
          >
            <TextField
              label="Search carts"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleSearchSubmit();
                }
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={handleSearchSubmit} aria-label="apply search">
                      <SearchIcon />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ flex: 1, minWidth: 240 }}
              helperText="Match cart id, session id, customer, or user email."
            />
            {searchInput && (
              <Button size="small" onClick={handleClearSearch}>
                Clear
              </Button>
            )}
            <FormControl sx={{ minWidth: 140 }} size="small">
              <InputLabel>Status</InputLabel>
              <Select value={statusFilter} label="Status" onChange={handleStatusChange}>
                <MenuItem value="all">All</MenuItem>
                <MenuItem value="ACTIVE">Active</MenuItem>
                <MenuItem value="ABANDONED">Abandoned</MenuItem>
                <MenuItem value="CONVERTED">Converted</MenuItem>
              </Select>
            </FormControl>
            <FormControl sx={{ minWidth: 140 }} size="small">
              <InputLabel>Time range</InputLabel>
              <Select value={rangeFilter} label="Time range" onChange={handleRangeChange}>
                <MenuItem value="24h">Last 24h</MenuItem>
                <MenuItem value="7d">Last 7d</MenuItem>
                <MenuItem value="30d">Last 30d</MenuItem>
                <MenuItem value="all">All</MenuItem>
              </Select>
            </FormControl>
            <FormControlLabel
              control={<Switch checked={nonEmptyOnly} onChange={handleToggleNonEmpty} />}
              label="Non-empty only"
            />
          </Stack>
        </CardContent>
      </Card>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : carts.length === 0 ? (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" align="center" color="text.secondary">
              No carts found
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card variant="outlined">
            <CardContent sx={{ overflowX: "auto" }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Status</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell>User</TableCell>
                    <TableCell>Items</TableCell>
                    <TableCell>Subtotal</TableCell>
                    <TableCell>Last activity</TableCell>
                    <TableCell>Order</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {carts.map((cart) => {
                    const customerName =
                      cart.customer.name1 ||
                      cart.customer.name2 ||
                      cart.customer.name ||
                      "Unnamed customer";
                    return (
                      <TableRow
                        key={cart.id}
                        hover
                        sx={{ cursor: "pointer" }}
                        onClick={() => handleRowNavigation(cart.id)}
                        onKeyDown={(event) => handleRowKeyDown(event, cart.id)}
                        role="button"
                        tabIndex={0}
                      >
                        <TableCell>
                          <Chip label={cart.status} color={statusColorMap[cart.status]} size="small" />
                        </TableCell>
                        <TableCell>
                          <Stack spacing={0.25}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {customerName}
                            </Typography>
                            {cart.customer.kw_customer_id && (
                              <Typography variant="caption" color="text.secondary">
                                KW#{cart.customer.kw_customer_id}
                              </Typography>
                            )}
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Stack spacing={0.25}>
                            <Typography variant="body2">{cart.user.name}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {cart.user.email}
                            </Typography>
                            <Chip label={cart.user.role} size="small" variant="outlined" />
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {cart.summary.distinctItems} item
                            {cart.summary.distinctItems === 1 ? "" : "s"} · {cart.summary.totalQty} qty
                          </Typography>
                        </TableCell>
                        <TableCell>{renderSubtotal(cart.summary)}</TableCell>
                        <TableCell>
                          <Tooltip title={new Date(cart.updatedAt).toLocaleString()}>
                            <Typography variant="body2">
                              {formatRelativeTime(cart.updatedAt)}
                            </Typography>
                          </Tooltip>
                        </TableCell>
                        <TableCell>{renderOrderInfo(cart.order)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mt: 2 }}
            flexWrap="wrap"
            spacing={1}
          >
            <Typography variant="body2" color="text.secondary">
              Showing {startIndex}-{endIndex} of {total} carts
            </Typography>
            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                variant="outlined"
                disabled={page === 0}
                onClick={() => setPage((prev) => Math.max(prev - 1, 0))}
              >
                Previous
              </Button>
              <Button
                size="small"
                variant="outlined"
                disabled={!hasMore}
                onClick={() => setPage((prev) => prev + 1)}
              >
                Next
              </Button>
            </Stack>
          </Stack>
        </>
      )}
    </Box>
  );
}
