"use client";

import * as React from "react";
import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Stack,
  Typography,
  Alert,
  CircularProgress,
  Divider,
  Box,
  Chip,
} from "@mui/material";
import { CreditCard as CreditIcon, Schedule as ScheduleIcon } from "@mui/icons-material";

interface Customer {
  id: string;
  name: string | null;
  kw_customer_id: number | null;
  creditLimitCents: number | null;
  netDays: number | null;
  outstandingBalance?: number;
}

interface CreditTermsDialogProps {
  customer: Customer | null;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function CreditTermsDialog({
  customer,
  open,
  onClose,
  onSuccess,
}: CreditTermsDialogProps) {
  const [creditLimit, setCreditLimit] = useState("");
  const [netDays, setNetDays] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  React.useEffect(() => {
    if (customer && open) {
      setCreditLimit(
        customer.creditLimitCents !== null
          ? (customer.creditLimitCents / 100).toFixed(2)
          : ""
      );
      setNetDays(
        customer.netDays !== null ? customer.netDays.toString() : ""
      );
      setError(null);
      setSuccess(false);
    }
  }, [customer, open]);

  const handleSubmit = async () => {
    if (!customer) return;

    setLoading(true);
    setError(null);

    try {
      const creditLimitCents = creditLimit
        ? Math.round(parseFloat(creditLimit) * 100)
        : null;
      const netDaysValue = netDays ? parseInt(netDays) : null;

      const response = await fetch(
        `/api/admin/customers/${customer.id}/credit-terms`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            creditLimitCents,
            netDays: netDaysValue,
          }),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to update credit terms");
      }

      setSuccess(true);
      setTimeout(() => {
        onSuccess?.();
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  const calculateAvailableCredit = () => {
    if (
      !customer ||
      customer.creditLimitCents === null ||
      customer.outstandingBalance === undefined
    ) {
      return null;
    }
    return customer.creditLimitCents - customer.outstandingBalance;
  };

  const availableCredit = calculateAvailableCredit();

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Stack direction="row" alignItems="center" gap={1}>
          <CreditIcon />
          <Typography variant="h6">Manage Credit Terms</Typography>
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        {customer && (
          <Stack spacing={3}>
            <Box>
              <Typography variant="subtitle2" color="text.secondary">
                Customer
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 600 }}>
                {customer.name || "Unnamed Customer"}
              </Typography>
              {customer.kw_customer_id && (
                <Typography variant="body2" color="text.secondary">
                  KW ID: {customer.kw_customer_id}
                </Typography>
              )}
            </Box>

            {customer.outstandingBalance !== undefined && (
              <Box>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Current Status
                </Typography>
                <Stack direction="row" spacing={2} flexWrap="wrap">
                  <Chip
                    label={`Outstanding: ${formatCurrency(customer.outstandingBalance)}`}
                    color={customer.outstandingBalance > 0 ? "warning" : "success"}
                    size="small"
                  />
                  {availableCredit !== null && (
                    <Chip
                      label={`Available: ${formatCurrency(availableCredit)}`}
                      color={availableCredit > 0 ? "success" : "error"}
                      size="small"
                    />
                  )}
                </Stack>
              </Box>
            )}

            <Divider />

            <TextField
              label="Credit Limit"
              value={creditLimit}
              onChange={(e) => setCreditLimit(e.target.value)}
              type="number"
              fullWidth
              placeholder="0.00"
              helperText="Maximum credit allowed for this customer (in dollars)"
              InputProps={{
                startAdornment: <Typography sx={{ mr: 0.5 }}>$</Typography>,
              }}
            />

            <TextField
              label="Net Days"
              value={netDays}
              onChange={(e) => setNetDays(e.target.value)}
              type="number"
              fullWidth
              placeholder="30"
              helperText="Number of days until invoice is due (e.g., Net 30)"
              InputProps={{
                startAdornment: <ScheduleIcon sx={{ mr: 0.5, fontSize: 20 }} />,
              }}
            />

            {error && <Alert severity="error">{error}</Alert>}
            {success && (
              <Alert severity="success">Credit terms updated successfully!</Alert>
            )}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading || success}
        >
          {loading ? <CircularProgress size={24} /> : "Save Changes"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
