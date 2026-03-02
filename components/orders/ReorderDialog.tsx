"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  CircularProgress,
  Alert,
  Checkbox,
  FormControlLabel,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Switch,
} from "@mui/material";
import {
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  ShoppingCart as ShoppingCartIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
} from "@mui/icons-material";
import type { ReorderPreviewResponse } from "@/types/reorder";
import { useRouter } from "next/navigation";
import { useSWRConfig } from "swr";

interface ReorderDialogProps {
  open: boolean;
  onClose: () => void;
  orderId: string;
}

export function ReorderDialog({ open, onClose, orderId }: ReorderDialogProps) {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [preview, setPreview] = useState<ReorderPreviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [replaceMode, setReplaceMode] = useState(false);

  // Track which items are selected (default: include unchanged and changed, exclude unavailable)
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());

  const fetchPreview = React.useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/reorder/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to load preview");
      }

      const data: ReorderPreviewResponse = await response.json();
      setPreview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  // Fetch preview when dialog opens
  useEffect(() => {
    if (open && orderId) {
      fetchPreview();
    } else {
      // Reset state when dialog closes
      setPreview(null);
      setError(null);
      setSuccessMessage(null);
      setSelectedProductIds(new Set());
      setReplaceMode(false);
    }
  }, [open, orderId, fetchPreview]);

  // Auto-select available items when preview loads
  useEffect(() => {
    if (preview) {
      const autoSelected = new Set<string>();
      preview.lines.forEach((line) => {
        if (line.status !== "unavailable") {
          autoSelected.add(line.productId);
        }
      });
      setSelectedProductIds(autoSelected);
    }
  }, [preview]);

  const handleCommit = async () => {
    if (!preview || selectedProductIds.size === 0) return;

    setCommitting(true);
    setError(null);

    try {
      const response = await fetch("/api/reorder/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          acceptedProductIds: Array.from(selectedProductIds),
          mode: replaceMode ? "replace" : "merge",
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to add items to cart");
      }

      const data = await response.json();
      setSuccessMessage(
        `Successfully added ${data.addedCount} item(s) to your cart!`
      );
      
      // Refresh cart data
      await mutate("/api/cart/summary");

      // Close dialog after brief delay and navigate to cart
      setTimeout(() => {
        onClose();
        router.push("/cart");
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setCommitting(false);
    }
  };

  const toggleSelection = (productId: string, isAvailable: boolean) => {
    if (!isAvailable) return; // Can't select unavailable items

    setSelectedProductIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  };

  const formatCurrency = (cents: number | null) => {
    if (cents === null) return "N/A";
    return `$${(cents / 100).toFixed(2)}`;
  };

  const getPriceChange = (historical: number, current: number | null) => {
    if (current === null) return null;
    const diff = current - historical;
    const percent = ((diff / historical) * 100).toFixed(1);
    return { diff, percent };
  };

  const groupedLines = React.useMemo(() => {
    if (!preview) return { unchanged: [], changed: [], unavailable: [] };

    return {
      unchanged: preview.lines.filter((l) => l.status === "unchanged"),
      changed: preview.lines.filter((l) => l.status === "changed"),
      unavailable: preview.lines.filter((l) => l.status === "unavailable"),
    };
  }, [preview]);

  const hasExistingCartItems = false; // TODO: Fetch from cart API if needed

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={1}>
          <ShoppingCartIcon />
          <Typography variant="h6">Reorder</Typography>
        </Stack>
      </DialogTitle>

      <DialogContent>
        {loading && (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
            <CircularProgress />
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {successMessage && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {successMessage}
          </Alert>
        )}

        {!loading && preview && (
          <Stack spacing={3}>
            {/* Info about cart merge/replace */}
            {hasExistingCartItems && (
              <Alert severity="info">
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Typography variant="body2" sx={{ flex: 1 }}>
                    You have items in your cart. Choose whether to add to or replace them.
                  </Typography>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={replaceMode}
                        onChange={(e) => setReplaceMode(e.target.checked)}
                      />
                    }
                    label={replaceMode ? "Replace Cart" : "Merge with Cart"}
                  />
                </Stack>
              </Alert>
            )}

            {/* Unchanged items */}
            {groupedLines.unchanged.length > 0 && (
              <Box>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                  <CheckCircleIcon color="success" fontSize="small" />
                  <Typography variant="subtitle1" fontWeight={600}>
                    Unchanged Items ({groupedLines.unchanged.length})
                  </Typography>
                </Stack>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell padding="checkbox">
                          <Checkbox
                            checked={groupedLines.unchanged.every((l) =>
                              selectedProductIds.has(l.productId)
                            )}
                            onChange={(e) => {
                              setSelectedProductIds((prev) => {
                                const next = new Set(prev);
                                groupedLines.unchanged.forEach((l) => {
                                  if (e.target.checked) {
                                    next.add(l.productId);
                                  } else {
                                    next.delete(l.productId);
                                  }
                                });
                                return next;
                              });
                            }}
                          />
                        </TableCell>
                        <TableCell>Product</TableCell>
                        <TableCell align="right">Qty</TableCell>
                        <TableCell align="right">Unit Price</TableCell>
                        <TableCell align="right">Total</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {groupedLines.unchanged.map((line) => (
                        <TableRow key={line.productId}>
                          <TableCell padding="checkbox">
                            <Checkbox
                              checked={selectedProductIds.has(line.productId)}
                              onChange={() => toggleSelection(line.productId, true)}
                            />
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2">{line.name.en}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {line.historicalSkuLabel}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">{line.qty}</TableCell>
                          <TableCell align="right">
                            {formatCurrency(line.currentUnitPrice)}
                          </TableCell>
                          <TableCell align="right">
                            {formatCurrency(
                              (line.currentUnitPrice ?? 0) * line.qty
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}

            {/* Changed items */}
            {groupedLines.changed.length > 0 && (
              <Box>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                  <WarningIcon color="warning" fontSize="small" />
                  <Typography variant="subtitle1" fontWeight={600}>
                    Changed Items ({groupedLines.changed.length})
                  </Typography>
                </Stack>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell padding="checkbox">
                          <Checkbox
                            checked={groupedLines.changed.every((l) =>
                              selectedProductIds.has(l.productId)
                            )}
                            onChange={(e) => {
                              setSelectedProductIds((prev) => {
                                const next = new Set(prev);
                                groupedLines.changed.forEach((l) => {
                                  if (e.target.checked) {
                                    next.add(l.productId);
                                  } else {
                                    next.delete(l.productId);
                                  }
                                });
                                return next;
                              });
                            }}
                          />
                        </TableCell>
                        <TableCell>Product</TableCell>
                        <TableCell align="right">Qty</TableCell>
                        <TableCell align="right">Price</TableCell>
                        <TableCell>Change</TableCell>
                        <TableCell align="right">Total</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {groupedLines.changed.map((line) => {
                        const priceChange = getPriceChange(
                          line.historicalUnitPrice,
                          line.currentUnitPrice
                        );
                        const isIncrease = priceChange && priceChange.diff > 0;

                        return (
                          <TableRow key={line.productId}>
                            <TableCell padding="checkbox">
                              <Checkbox
                                checked={selectedProductIds.has(line.productId)}
                                onChange={() => toggleSelection(line.productId, true)}
                              />
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">{line.name.en}</Typography>
                              <Typography variant="caption" color="text.secondary">
                                {line.historicalSkuLabel}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">{line.qty}</TableCell>
                            <TableCell align="right">
                              <Stack alignItems="flex-end">
                                <Typography
                                  variant="body2"
                                  sx={{ textDecoration: "line-through" }}
                                  color="text.secondary"
                                >
                                  {formatCurrency(line.historicalUnitPrice)}
                                </Typography>
                                <Typography variant="body2" fontWeight={600}>
                                  {formatCurrency(line.currentUnitPrice)}
                                </Typography>
                              </Stack>
                            </TableCell>
                            <TableCell>
                              {priceChange && (
                                <Chip
                                  size="small"
                                  icon={
                                    isIncrease ? (
                                      <TrendingUpIcon fontSize="small" />
                                    ) : (
                                      <TrendingDownIcon fontSize="small" />
                                    )
                                  }
                                  label={`${isIncrease ? "+" : ""}${priceChange.percent}%`}
                                  color={isIncrease ? "error" : "success"}
                                  sx={{ fontWeight: 600 }}
                                />
                              )}
                            </TableCell>
                            <TableCell align="right">
                              {formatCurrency(
                                (line.currentUnitPrice ?? 0) * line.qty
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}

            {/* Unavailable items */}
            {groupedLines.unavailable.length > 0 && (
              <Box>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                  <ErrorIcon color="error" fontSize="small" />
                  <Typography variant="subtitle1" fontWeight={600}>
                    Unavailable Items ({groupedLines.unavailable.length})
                  </Typography>
                </Stack>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Product</TableCell>
                        <TableCell align="right">Qty</TableCell>
                        <TableCell>Reason</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {groupedLines.unavailable.map((line) => (
                        <TableRow key={line.productId} sx={{ opacity: 0.6 }}>
                          <TableCell>
                            <Typography variant="body2">{line.name.en}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {line.historicalSkuLabel}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">{line.qty}</TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={0.5} flexWrap="wrap">
                              {line.reasons.map((reason) => (
                                <Chip
                                  key={reason}
                                  label={reason.replace(/_/g, " ")}
                                  size="small"
                                  color="error"
                                  variant="outlined"
                                />
                              ))}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}

            {/* Summary */}
            <Box sx={{ p: 2, bgcolor: "background.default", borderRadius: 1 }}>
              <Typography variant="body2" color="text.secondary">
                <strong>{selectedProductIds.size}</strong> item(s) selected to add to cart
              </Typography>
            </Box>
          </Stack>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={committing}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleCommit}
          disabled={
            loading ||
            committing ||
            !preview ||
            selectedProductIds.size === 0 ||
            !!successMessage
          }
          startIcon={
            committing ? (
              <CircularProgress size={16} color="inherit" />
            ) : (
              <ShoppingCartIcon />
            )
          }
        >
          {committing ? "Adding..." : "Add to Cart"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
