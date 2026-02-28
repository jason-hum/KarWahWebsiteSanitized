"use client";

import * as React from "react";
import { useState, useEffect, useCallback } from "react";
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
  TableSortLabel,
  Typography,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
  Pagination,
  IconButton,
  Menu,
  MenuItem,
  FormControlLabel,
  Switch,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import {
  Refresh as RefreshIcon,
  MoreVert as MoreVertIcon,
  Edit as EditIcon,
  CreditCard as CreditCardIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
} from "@mui/icons-material";
import CreditTermsDialog from "@/components/admin/CreditTermsDialog";

interface Customer {
  id: string;
  name: string | null;
  kw_customer_id: number | null;
  address: string | null;
  creditLimitCents: number | null;
  netDays: number | null;
  spend30d: number;
  lastOrderDate: string | null;
  totalOrders: number;
  users: Array<{
    id: string;
    email: string;
    name: string;
  }>;
  isActive: boolean;
  controlAccount: string | null;
  termsCode: string | null;
  name1: string | null;
  name2: string | null;
  street1: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  zipPostalCode: string | null;
  telephone: string | null;
  fax: string | null;
  contactName: string | null;
  contactEmail: string | null;
  salesperson: string | null;
  reportGroup: string | null;
  territory: string | null;
}

interface Stats {
  active: number;
  newThisMonth: number;
  total: number;
  creditOnHold: number;
}

type SortKey =
  | "name"
  | "address"
  | "primaryUser"
  | "lastOrderDate"
  | "spend30d"
  | "totalOrders"
  | "creditLimitCents"
  | "netDays";
type SortOrder = "asc" | "desc";

const PAGE_SIZE = 25;

function CustomerRow({
  customer,
  onUpdate,
  onDelete,
}: {
  customer: Customer;
  onUpdate: () => void;
  onDelete: (customer: Customer) => void;
}) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [creditDialogOpen, setCreditDialogOpen] = useState(false);
  const [confirmSaveDialogOpen, setConfirmSaveDialogOpen] = useState(false);
  const [editData, setEditData] = useState({
    name: customer.name || "",
    address: customer.address || "",
    kw_customer_id: customer.kw_customer_id?.toString() || "",
    isActive: customer.isActive,
    controlAccount: customer.controlAccount || "",
    termsCode: customer.termsCode || "",
    name1: customer.name1 || "",
    name2: customer.name2 || "",
    street1: customer.street1 || "",
    city: customer.city || "",
    state: customer.state || "",
    country: customer.country || "",
    zipPostalCode: customer.zipPostalCode || "",
    telephone: customer.telephone || "",
    fax: customer.fax || "",
    contactName: customer.contactName || "",
    contactEmail: customer.contactEmail || "",
    salesperson: customer.salesperson || "",
    reportGroup: customer.reportGroup || "",
    territory: customer.territory || "",
  });
  const [updating, setUpdating] = useState(false);

  const formatCurrency = (cents: number) => `$${(cents / 100).toFixed(2)}`;
  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Never";
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleViewDetails = () => {
    setDetailsDialogOpen(true);
    handleMenuClose();
  };

  const handleEdit = () => {
    setEditDialogOpen(true);
    handleMenuClose();
  };

  const handleCreditTerms = () => {
    setCreditDialogOpen(true);
    handleMenuClose();
  };

  const handleSaveEditClick = () => {
    setConfirmSaveDialogOpen(true);
  };

  const handleConfirmSave = async () => {
    setConfirmSaveDialogOpen(false);
    setUpdating(true);
    try {
      const response = await fetch(`/api/admin/customers/${customer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editData.name,
          address: editData.address,
          kw_customer_id: editData.kw_customer_id
            ? parseInt(editData.kw_customer_id)
            : null,
          isActive: editData.isActive,
          controlAccount: editData.controlAccount || null,
          termsCode: editData.termsCode || null,
          name1: editData.name1 || null,
          name2: editData.name2 || null,
          street1: editData.street1 || null,
          city: editData.city || null,
          state: editData.state || null,
          country: editData.country || null,
          zipPostalCode: editData.zipPostalCode || null,
          telephone: editData.telephone || null,
          fax: editData.fax || null,
          contactName: editData.contactName || null,
          contactEmail: editData.contactEmail || null,
          salesperson: editData.salesperson || null,
          reportGroup: editData.reportGroup || null,
          territory: editData.territory || null,
        }),
      });

      if (response.ok) {
        setEditDialogOpen(false);
        onUpdate();
      }
    } catch (error) {
      console.error("Error updating customer:", error);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <>
      <TableRow hover>
        <TableCell>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {customer.name || "Unnamed Customer"}
          </Typography>
          {customer.kw_customer_id && (
            <Typography variant="caption" color="text.secondary">
              KW#{customer.kw_customer_id}
            </Typography>
          )}
        </TableCell>
        <TableCell>
          {customer.address ? (
            <Typography variant="body2" sx={{ whiteSpace: "pre-line" }}>
              {customer.address}
            </Typography>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No address
            </Typography>
          )}
        </TableCell>
        <TableCell>
          {customer.users.length > 0 ? (
            <>
              <Typography variant="body2">{customer.users[0].name}</Typography>
              <Typography variant="caption" color="text.secondary">
                {customer.users[0].email}
              </Typography>
            </>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No users
            </Typography>
          )}
        </TableCell>
        <TableCell>{formatDate(customer.lastOrderDate)}</TableCell>
        <TableCell align="right">{formatCurrency(customer.spend30d)}</TableCell>
        <TableCell align="right">{customer.totalOrders}</TableCell>
        <TableCell>
          {customer.creditLimitCents !== null ? (
            <Chip
              size="small"
              label={formatCurrency(customer.creditLimitCents)}
              color="primary"
              variant="outlined"
            />
          ) : (
            <Typography variant="body2" color="text.secondary">
              Not set
            </Typography>
          )}
        </TableCell>
        <TableCell>
          {customer.netDays !== null ? (
            <Typography variant="body2">Net {customer.netDays}</Typography>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Not set
            </Typography>
          )}
        </TableCell>
        <TableCell align="right">
          <IconButton size="small" onClick={handleMenuOpen}>
            <MoreVertIcon fontSize="small" />
          </IconButton>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
          >
            <MenuItem onClick={handleViewDetails}>
              <EditIcon fontSize="small" sx={{ mr: 1 }} />
              View Details
            </MenuItem>
            <MenuItem onClick={handleEdit}>
              <EditIcon fontSize="small" sx={{ mr: 1 }} />
              Edit Details
            </MenuItem>
            <MenuItem onClick={handleCreditTerms}>
              <CreditCardIcon fontSize="small" sx={{ mr: 1 }} />
              Credit Terms
            </MenuItem>
            <MenuItem
              onClick={() => {
                handleMenuClose();
                onDelete(customer);
              }}
            >
              <DeleteIcon fontSize="small" sx={{ mr: 1 }} />
              Delete Customer
            </MenuItem>
          </Menu>
        </TableCell>
      </TableRow>

      <Dialog
        open={detailsDialogOpen}
        onClose={() => setDetailsDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Customer Details</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3} sx={{ mt: 1 }}>
            {/* Basic Information */}
            <Box>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1.5 }}>
                Basic Information
              </Typography>
              <Stack spacing={1}>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Customer Name 1:</Typography>
                  <Typography variant="body2">{customer.name1 || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Customer Name 2:</Typography>
                  <Typography variant="body2">{customer.name2 || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">KW Customer ID:</Typography>
                  <Typography variant="body2">{customer.kw_customer_id || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Active:</Typography>
                  <Chip
                    size="small"
                    label={customer.isActive ? "Active" : "Inactive"}
                    color={customer.isActive ? "success" : "default"}
                  />
                </Box>
              </Stack>
            </Box>

            <Divider />

            {/* Address Information */}
            <Box>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1.5 }}>
                Address Information
              </Typography>
              <Stack spacing={1}>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Street:</Typography>
                  <Typography variant="body2">{customer.street1 || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">City:</Typography>
                  <Typography variant="body2">{customer.city || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">State:</Typography>
                  <Typography variant="body2">{customer.state || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Country:</Typography>
                  <Typography variant="body2">{customer.country || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Zip/Postal Code:</Typography>
                  <Typography variant="body2">{customer.zipPostalCode || "-"}</Typography>
                </Box>
              </Stack>
            </Box>

            <Divider />

            {/* Contact Information */}
            <Box>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1.5 }}>
                Contact Information
              </Typography>
              <Stack spacing={1}>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Contact Name:</Typography>
                  <Typography variant="body2">{customer.contactName || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Contact Email:</Typography>
                  <Typography variant="body2">{customer.contactEmail || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Telephone:</Typography>
                  <Typography variant="body2">{customer.telephone || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Fax:</Typography>
                  <Typography variant="body2">{customer.fax || "-"}</Typography>
                </Box>
              </Stack>
            </Box>

            <Divider />

            {/* Business Information */}
            <Box>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1.5 }}>
                Business Information
              </Typography>
              <Stack spacing={1}>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Control Account:</Typography>
                  <Typography variant="body2">{customer.controlAccount || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Terms Code:</Typography>
                  <Typography variant="body2">{customer.termsCode || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Salesperson:</Typography>
                  <Typography variant="body2">{customer.salesperson || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Report Group:</Typography>
                  <Typography variant="body2">{customer.reportGroup || "-"}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" color="text.secondary">Territory:</Typography>
                  <Typography variant="body2">{customer.territory || "-"}</Typography>
                </Box>
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Edit Customer Details</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3} sx={{ mt: 1 }}>
            {/* Basic Information */}
            <Box>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>
                Basic Information
              </Typography>
              <Stack spacing={2}>
                <TextField
                  label="Customer Name 1"
                  value={editData.name1}
                  onChange={(e) => setEditData({ ...editData, name1: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Customer Name 2"
                  value={editData.name2}
                  onChange={(e) => setEditData({ ...editData, name2: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="KW Customer ID"
                  value={editData.kw_customer_id}
                  onChange={(e) =>
                    setEditData({ ...editData, kw_customer_id: e.target.value })
                  }
                  type="number"
                  fullWidth
                  helperText="Legacy customer ID from Kar Wah system"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={editData.isActive}
                      onChange={(e) =>
                        setEditData({ ...editData, isActive: e.target.checked })
                      }
                    />
                  }
                  label="Active"
                />
              </Stack>
            </Box>

            <Divider />

            {/* Address Information */}
            <Box>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>
                Address Information
              </Typography>
              <Stack spacing={2}>
                <TextField
                  label="Street 1"
                  value={editData.street1}
                  onChange={(e) => setEditData({ ...editData, street1: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="City"
                  value={editData.city}
                  onChange={(e) => setEditData({ ...editData, city: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="State"
                  value={editData.state}
                  onChange={(e) => setEditData({ ...editData, state: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Country"
                  value={editData.country}
                  onChange={(e) => setEditData({ ...editData, country: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Zip/Postal Code"
                  value={editData.zipPostalCode}
                  onChange={(e) =>
                    setEditData({ ...editData, zipPostalCode: e.target.value })
                  }
                  fullWidth
                />
              </Stack>
            </Box>

            <Divider />

            {/* Contact Information */}
            <Box>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>
                Contact Information
              </Typography>
              <Stack spacing={2}>
                <TextField
                  label="Contact Name"
                  value={editData.contactName}
                  onChange={(e) =>
                    setEditData({ ...editData, contactName: e.target.value })
                  }
                  fullWidth
                />
                <TextField
                  label="Contact Email"
                  value={editData.contactEmail}
                  onChange={(e) =>
                    setEditData({ ...editData, contactEmail: e.target.value })
                  }
                  fullWidth
                  type="email"
                />
                <TextField
                  label="Telephone"
                  value={editData.telephone}
                  onChange={(e) =>
                    setEditData({ ...editData, telephone: e.target.value })
                  }
                  fullWidth
                />
                <TextField
                  label="Fax"
                  value={editData.fax}
                  onChange={(e) => setEditData({ ...editData, fax: e.target.value })}
                  fullWidth
                />
              </Stack>
            </Box>

            <Divider />

            {/* Business Information */}
            <Box>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>
                Business Information
              </Typography>
              <Stack spacing={2}>
                <TextField
                  label="Control Account"
                  value={editData.controlAccount}
                  onChange={(e) =>
                    setEditData({ ...editData, controlAccount: e.target.value })
                  }
                  fullWidth
                />
                <TextField
                  label="Terms Code"
                  value={editData.termsCode}
                  onChange={(e) =>
                    setEditData({ ...editData, termsCode: e.target.value })
                  }
                  fullWidth
                />
                <TextField
                  label="Salesperson"
                  value={editData.salesperson}
                  onChange={(e) =>
                    setEditData({ ...editData, salesperson: e.target.value })
                  }
                  fullWidth
                />
                <TextField
                  label="Report Group"
                  value={editData.reportGroup}
                  onChange={(e) =>
                    setEditData({ ...editData, reportGroup: e.target.value })
                  }
                  fullWidth
                />
                <TextField
                  label="Territory"
                  value={editData.territory}
                  onChange={(e) =>
                    setEditData({ ...editData, territory: e.target.value })
                  }
                  fullWidth
                />
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSaveEditClick}
            variant="contained"
            disabled={updating}
          >
            {updating ? <CircularProgress size={24} /> : "Save"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={confirmSaveDialogOpen}
        onClose={() => setConfirmSaveDialogOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Confirm Changes</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to save these changes for{" "}
            <strong>{customer.name1 || customer.name || "this customer"}</strong>?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmSaveDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleConfirmSave}
            variant="contained"
            disabled={updating}
          >
            {updating ? <CircularProgress size={20} /> : "Yes, Save"}
          </Button>
        </DialogActions>
      </Dialog>

      <CreditTermsDialog
        customer={customer}
        open={creditDialogOpen}
        onClose={() => setCreditDialogOpen(false)}
        onSuccess={onUpdate}
      />
    </>
  );
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [sortBy, setSortBy] = useState<SortKey>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    kw_customer_id: "",
    address: "",
    priceGroupCode: "",
    percent_bp: "",
    absolute_off_cents: "",
    credit_limit: "",
    net_days: "",
  });
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const offset = page * PAGE_SIZE;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const currentPage = totalPages === 0 ? 1 : Math.min(totalPages, page + 1);

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        sortBy,
        sortOrder,
        limit: PAGE_SIZE.toString(),
        offset: offset.toString(),
      });
      const response = await fetch(`/api/admin/customers?${params.toString()}`);
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || "Failed to fetch customers");
      }
      const data = await response.json();
      const totalCount = typeof data.total === "number" ? data.total : 0;

      if (totalCount === 0 && page !== 0) {
        setCustomers([]);
        setStats(data.stats ?? null);
        setTotal(0);
        setPage(0);
        return;
      }

      if (data.customers.length === 0 && totalCount > 0 && page > 0) {
        const lastPage = Math.max(0, Math.ceil(totalCount / PAGE_SIZE) - 1);
        if (lastPage !== page) {
          setStats(data.stats ?? null);
          setTotal(totalCount);
          setPage(lastPage);
          return;
        }
      }

      setCustomers(data.customers);
      setStats(data.stats ?? null);
      setTotal(totalCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [sortBy, sortOrder, offset, page]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
      setPage(0);
      return;
    }
    setSortBy(key);
    setSortOrder("asc");
    setPage(0);
  };

  const handlePageChange = (_: React.ChangeEvent<unknown>, value: number) => {
    setPage(value - 1);
  };

  const resetCreateForm = () => {
    setCreateForm({
      name: "",
      kw_customer_id: "",
      address: "",
      priceGroupCode: "",
      percent_bp: "",
      absolute_off_cents: "",
      credit_limit: "",
      net_days: "",
    });
  };

  const handleCreateSubmit = async () => {
    const name = createForm.name.trim();
    if (!name) {
      setCreateError("Customer name is required");
      return;
    }

    const trimmedKw = createForm.kw_customer_id.trim();
    let kwCustomerId: number | null = null;
    if (trimmedKw) {
      const parsedKw = parseInt(trimmedKw, 10);
      if (Number.isNaN(parsedKw)) {
        setCreateError("KW Customer ID must be a number");
        return;
      }
      kwCustomerId = parsedKw;
    }

    const priceGroupCode = createForm.priceGroupCode.trim() || null;

    const percentBpTrim = createForm.percent_bp.trim();
    let percentBp: number | null = null;
    if (percentBpTrim) {
      const parsedPercent = parseInt(percentBpTrim, 10);
      if (Number.isNaN(parsedPercent)) {
        setCreateError("Percent rebate must be a whole number");
        return;
      }
      percentBp = parsedPercent;
    }

    const absoluteOffTrim = createForm.absolute_off_cents.trim();
    let absoluteOffCents: number | null = null;
    if (absoluteOffTrim) {
      const parsedAbsoluteOff = parseFloat(absoluteOffTrim);
      if (Number.isNaN(parsedAbsoluteOff)) {
        setCreateError("Absolute discount must be a number");
        return;
      }
      absoluteOffCents = Math.round(parsedAbsoluteOff * 100);
    }

    const creditLimitTrim = createForm.credit_limit.trim();
    let creditLimitCents: number | null = null;
    if (creditLimitTrim) {
      const parsedCredit = parseFloat(creditLimitTrim);
      if (Number.isNaN(parsedCredit)) {
        setCreateError("Credit limit must be a number");
        return;
      }
      creditLimitCents = Math.round(parsedCredit * 100);
    }

    const netDaysTrim = createForm.net_days.trim();
    let netDaysValue: number | null = null;
    if (netDaysTrim) {
      const parsedNet = parseInt(netDaysTrim, 10);
      if (Number.isNaN(parsedNet)) {
        setCreateError("Net days must be a number");
        return;
      }
      netDaysValue = parsedNet;
    }

    const address = createForm.address.trim();

    setIsCreating(true);
    setCreateError(null);

    try {
      const response = await fetch("/api/admin/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          kw_customer_id: kwCustomerId,
        address: address || null,
        priceGroupCode,
        percent_bp: percentBp,
        absolute_off_cents: absoluteOffCents,
        creditLimitCents,
        netDays: netDaysValue,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to create customer");
      }

      resetCreateForm();
      setCreateDialogOpen(false);
      if (page !== 0) {
        setPage(0);
      } else {
        fetchCustomers();
      }
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Failed to create customer"
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteRequest = (customer: Customer) => {
    setDeletingCustomer(customer);
    setDeletePassword("");
    setDeleteError(null);
    setDeleteDialogOpen(true);
  };

  const handleCancelDelete = () => {
    setDeleteDialogOpen(false);
    setDeletingCustomer(null);
    setDeletePassword("");
    setDeleteError(null);
  };

  const handleConfirmDelete = () => {
    setDeleteDialogOpen(false);
    setPasswordDialogOpen(true);
  };

  const handlePasswordDialogClose = () => {
    setPasswordDialogOpen(false);
    setDeletingCustomer(null);
    setDeletePassword("");
    setDeleteError(null);
  };

  const handleDeletePasswordSubmit = async () => {
    if (!deletingCustomer) return;
    if (!deletePassword) {
      setDeleteError("Password is required");
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);

    try {
      const response = await fetch(
        `/api/admin/customers/${deletingCustomer.id}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: deletePassword }),
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to delete customer");
      }

      handlePasswordDialogClose();
      fetchCustomers();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete customer"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const formatCurrency = (cents: number) => `$${(cents / 100).toFixed(2)}`;

  // Calculate average order value
  const avgOrder =
    customers.length > 0
      ? customers.reduce((sum, c) => sum + c.spend30d, 0) /
        customers.reduce((sum, c) => sum + (c.totalOrders || 0), 0)
      : 0;

  const startIndex = total === 0 ? 0 : offset + 1;
  const endIndex = Math.min(offset + customers.length, total);
  const hasMore = offset + customers.length < total;

  return (
    <Box sx={{ p: { xs: 1, md: 0 } }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 2, gap: 1 }}
      >
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Customers
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button
            variant="contained"
            size="small"
            startIcon={<AddIcon />}
            onClick={() => {
              resetCreateForm();
              setCreateDialogOpen(true);
              setCreateError(null);
            }}
          >
            Add Customer
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={fetchCustomers}
          >
            Refresh
          </Button>
        </Stack>
      </Stack>

      {stats && (
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid size={{ xs: 12, md: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  Active Customers
                </Typography>
                <Typography variant="h5" sx={{ mt: 0.5 }}>
                  {stats.active}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  New This Month
                </Typography>
                <Typography variant="h5" sx={{ mt: 0.5 }}>
                  {stats.newThisMonth}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  Total Customers
                </Typography>
                <Typography variant="h5" sx={{ mt: 0.5 }}>
                  {stats.total}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" color="text.secondary">
                  Avg Order Value
                </Typography>
                <Typography variant="h5" sx={{ mt: 0.5 }}>
                  {formatCurrency(Math.round(avgOrder))}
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

      {!loading && !error && customers.length === 0 && (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" color="text.secondary" align="center">
              No customers found
            </Typography>
          </CardContent>
        </Card>
      )}

      {!loading && !error && customers.length > 0 && (
        <>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>
                All Customers
              </Typography>
              <Divider sx={{ mb: 1 }} />
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sortDirection={sortBy === "name" ? sortOrder : false}>
                      <TableSortLabel
                        active={sortBy === "name"}
                        direction={sortBy === "name" ? sortOrder : "asc"}
                        onClick={() => handleSort("name")}
                      >
                        Customer
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sortDirection={sortBy === "address" ? sortOrder : false}>
                      <TableSortLabel
                        active={sortBy === "address"}
                        direction={sortBy === "address" ? sortOrder : "asc"}
                        onClick={() => handleSort("address")}
                      >
                        Address
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sortDirection={sortBy === "primaryUser" ? sortOrder : false}>
                      <TableSortLabel
                        active={sortBy === "primaryUser"}
                        direction={sortBy === "primaryUser" ? sortOrder : "asc"}
                        onClick={() => handleSort("primaryUser")}
                      >
                        Primary User
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sortDirection={sortBy === "lastOrderDate" ? sortOrder : false}>
                      <TableSortLabel
                        active={sortBy === "lastOrderDate"}
                        direction={sortBy === "lastOrderDate" ? sortOrder : "asc"}
                        onClick={() => handleSort("lastOrderDate")}
                      >
                        Last Order
                      </TableSortLabel>
                    </TableCell>
                    <TableCell align="right" sortDirection={sortBy === "spend30d" ? sortOrder : false}>
                      <TableSortLabel
                        active={sortBy === "spend30d"}
                        direction={sortBy === "spend30d" ? sortOrder : "asc"}
                        onClick={() => handleSort("spend30d")}
                      >
                        30d Spend
                      </TableSortLabel>
                    </TableCell>
                    <TableCell align="right" sortDirection={sortBy === "totalOrders" ? sortOrder : false}>
                      <TableSortLabel
                        active={sortBy === "totalOrders"}
                        direction={sortBy === "totalOrders" ? sortOrder : "asc"}
                        onClick={() => handleSort("totalOrders")}
                      >
                        Total Orders
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sortDirection={sortBy === "creditLimitCents" ? sortOrder : false}>
                      <TableSortLabel
                        active={sortBy === "creditLimitCents"}
                        direction={sortBy === "creditLimitCents" ? sortOrder : "asc"}
                        onClick={() => handleSort("creditLimitCents")}
                      >
                        Credit Limit
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sortDirection={sortBy === "netDays" ? sortOrder : false}>
                      <TableSortLabel
                        active={sortBy === "netDays"}
                        direction={sortBy === "netDays" ? sortOrder : "asc"}
                        onClick={() => handleSort("netDays")}
                      >
                        Terms
                      </TableSortLabel>
                    </TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {customers.map((customer) => (
                    <CustomerRow
                      key={customer.id}
                      customer={customer}
                      onUpdate={fetchCustomers}
                      onDelete={handleDeleteRequest}
                    />
                  ))}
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
              Showing {startIndex}-{endIndex} of {total} customers
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center">
              {totalPages > 1 && (
                <Pagination
                  count={totalPages}
                  page={currentPage}
                  onChange={handlePageChange}
                  size="small"
                  shape="rounded"
                  hidePrevButton
                  hideNextButton
                />
              )}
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
      <Dialog
        open={createDialogOpen}
        onClose={() => {
          setCreateDialogOpen(false);
          setCreateError(null);
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Add Customer</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Customer Name"
              value={createForm.name}
              onChange={(e) =>
                setCreateForm((prev) => ({ ...prev, name: e.target.value }))
              }
              fullWidth
            />
            <TextField
              label="KW Customer ID"
              type="number"
              value={createForm.kw_customer_id}
              onChange={(e) =>
                setCreateForm((prev) => ({
                  ...prev,
                  kw_customer_id: e.target.value,
                }))
              }
              fullWidth
              helperText="Legacy identifier from Kar Wah system"
            />
            <TextField
              label="Address"
              value={createForm.address}
              onChange={(e) =>
                setCreateForm((prev) => ({
                  ...prev,
                  address: e.target.value,
                }))
              }
              fullWidth
              multiline
              rows={3}
            />
            <Divider />
            <Typography variant="subtitle2" color="text.secondary">
              Optional Pricing Overrides
            </Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  label="Price Group Code"
                  value={createForm.priceGroupCode}
                  onChange={(e) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      priceGroupCode: e.target.value,
                    }))
                  }
                  fullWidth
                  helperText="Matches a price group defined in the system"
                />
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField
                  label="Percent Off (bp)"
                  value={createForm.percent_bp}
                  onChange={(e) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      percent_bp: e.target.value,
                    }))
                  }
                  type="number"
                  fullWidth
                  helperText="Negative for discount, positive for markup"
                />
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField
                  label="Absolute Discount ($)"
                  value={createForm.absolute_off_cents}
                  onChange={(e) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      absolute_off_cents: e.target.value,
                    }))
                  }
                  type="number"
                  fullWidth
                  helperText="Value will be converted to cents"
                />
              </Grid>
            </Grid>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  label="Credit Limit ($)"
                  value={createForm.credit_limit}
                  onChange={(e) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      credit_limit: e.target.value,
                    }))
                  }
                  type="number"
                  fullWidth
                  helperText="Used for credit term enforcement"
                />
              </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  label="Net Days"
                  value={createForm.net_days}
                  onChange={(e) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      net_days: e.target.value,
                    }))
                  }
                  type="number"
                  fullWidth
                  helperText="Invoice due window"
                />
              </Grid>
            </Grid>
            {createError && <Alert severity="error">{createError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setCreateDialogOpen(false);
              setCreateError(null);
            }}
            disabled={isCreating}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleCreateSubmit}
            disabled={isCreating}
          >
            {isCreating ? (
              <CircularProgress size={20} />
            ) : (
              "Create Customer"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={deleteDialogOpen}
        onClose={handleCancelDelete}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Delete Customer</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete{" "}
            <strong>{deletingCustomer?.name || "this customer"}</strong>?
            This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelDelete} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            color="error"
            onClick={handleConfirmDelete}
            disabled={isDeleting}
          >
            Delete Customer
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={passwordDialogOpen}
        onClose={handlePasswordDialogClose}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Enter your password to confirm deleting{" "}
            <strong>{deletingCustomer?.name || "this customer"}</strong>.
          </DialogContentText>
          <TextField
            label="Password"
            type="password"
            margin="dense"
            fullWidth
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleDeletePasswordSubmit();
              }
            }}
          />
          {deleteError && (
            <Alert severity="error" sx={{ mt: 1 }}>
              {deleteError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handlePasswordDialogClose} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeletePasswordSubmit}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <CircularProgress size={20} />
            ) : (
              "Delete Customer"
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
