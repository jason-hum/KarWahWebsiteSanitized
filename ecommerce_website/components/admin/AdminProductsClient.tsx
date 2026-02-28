"use client";

import { useState, useEffect, useCallback, type ChangeEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import type { AdminProduct } from "@/types/admin-product";
import {
  Stack,
  Paper,
  Typography,
  TextField,
  InputAdornment,
  Button,
  IconButton,
  TableSortLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Grid,
  Divider,
  CircularProgress,
  Pagination,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
} from "@mui/material";
import {
  Search as SearchIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ArrowBackIosNew,
  ArrowForwardIos,
} from "@mui/icons-material";

type ProductDataBase = Omit<AdminProduct, "createdAt" | "updatedAt">;
type ProductFormData = ProductDataBase & { tax_status?: string | null };
type SortKey =
  | "item_number"
  | "item_description"
  | "category_en"
  | "brand_en"
  | "selling_price"
  | "inventory_qty";
type SortOrder = "asc" | "desc";
const sortKeys: SortKey[] = [
  "item_number",
  "item_description",
  "category_en",
  "brand_en",
  "selling_price",
  "inventory_qty",
];

export default function AdminProductsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get("filter") ?? "all";
  const sortByParam = searchParams.get("sortBy") ?? "item_number";
  const sortOrderParam = searchParams.get("sortOrder") ?? "asc";
  const initialSortBy = sortKeys.includes(sortByParam as SortKey)
    ? (sortByParam as SortKey)
    : "item_number";
  const initialSortOrder = sortOrderParam === "desc" ? "desc" : "asc";
  const initialLowStockThreshold = Number(
    searchParams.get("lowStockThreshold") ?? "10"
  );
  const [filter, setFilter] = useState(initialFilter);
  const [sortBy, setSortBy] = useState<SortKey>(initialSortBy);
  const [sortOrder, setSortOrder] = useState<SortOrder>(initialSortOrder);
  const [lowStockThreshold, setLowStockThreshold] = useState(
    Number.isNaN(initialLowStockThreshold) ? 10 : initialLowStockThreshold
  );
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [offset, setOffset] = useState(0);
  const limit = 50;
  const totalPages = Math.ceil(total / limit);
  const currentPage =
    totalPages === 0 ? 1 : Math.min(totalPages, Math.floor(offset / limit) + 1);

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<AdminProduct | null>(null);
  const [formData, setFormData] = useState<Partial<ProductFormData>>({});
  const [password, setPassword] = useState("");
  const [pendingAction, setPendingAction] = useState<
    "create" | "update" | "delete" | null
  >(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const closeEditDialog = () => {
    setEditDialogOpen(false);
    setSelectedProduct(null);
    setFormData({});
  };
  const closeDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setSelectedProduct(null);
  };
  const closePasswordDialog = () => {
    setPasswordDialogOpen(false);
    setPassword("");
    setPendingAction(null);
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: offset.toString(),
        ...(searchTerm && { search: searchTerm }),
        ...(filter && filter !== "all" ? { filter } : {}),
        sortBy,
        sortOrder,
        ...(filter === "low_stock"
          ? { lowStockThreshold: lowStockThreshold.toString() }
          : {}),
      });

      const response = await fetch(`/api/admin/products?${params}`);
      if (!response.ok) throw new Error("Failed to fetch products");

      const data = await response.json();
      setProducts(data.products);
      setTotal(data.total);
    } catch (error) {
      console.error("Error fetching products:", error);
      alert("Failed to fetch products");
    } finally {
      setLoading(false);
    }
  }, [limit, offset, searchTerm, filter, sortBy, sortOrder, lowStockThreshold]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    setOffset(0);
  }, [filter, sortBy, sortOrder, lowStockThreshold]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filter && filter !== "all") {
      params.set("filter", filter);
    }
    params.set("sortBy", sortBy);
    params.set("sortOrder", sortOrder);
    if (filter === "low_stock") {
      params.set("lowStockThreshold", lowStockThreshold.toString());
    }
    const query = params.toString();
    router.replace(query ? `/dashboard/products?${query}` : "/dashboard/products");
  }, [filter, sortBy, sortOrder, lowStockThreshold, router]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setOffset(0);
  };

  const handleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortBy(key);
    setSortOrder("asc");
  };

  const handleEdit = (product: AdminProduct) => {
    setSelectedProduct(product);
    setFormData(product);
    setEditDialogOpen(true);
  };

  const handleAdd = () => {
    setSelectedProduct(null);
    setFormData({
      item_number: "",
      item_description: "",
      selling_price: "",
      thumb_url: "/thumbs/no_image_found.webp",
    });
    setEditDialogOpen(true);
  };

  const handleDelete = (product: AdminProduct) => {
    setSelectedProduct(product);
    setDeleteDialogOpen(true);
  };

  const handlePageChange = (_: ChangeEvent<unknown>, value: number) => {
    setOffset((value - 1) * limit);
  };

  const handleSubmit = () => {
    setPendingAction(selectedProduct ? "update" : "create");
    setPasswordDialogOpen(true);
  };

  const confirmDelete = () => {
    setPendingAction("delete");
    setDeleteDialogOpen(false);
    setPasswordDialogOpen(true);
  };

  const executeAction = async () => {
    if (!password) {
      alert("Password is required");
      return;
    }

    setIsSubmitting(true);

    try {
      if (pendingAction === "create") {
        const response = await fetch("/api/admin/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            password,
            productData: formData,
          }),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Failed to create product");
        }

        alert("Product created successfully");
        closeEditDialog();
      } else if (pendingAction === "update" && selectedProduct) {
        const response = await fetch("/api/admin/products", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            password,
            item_number: selectedProduct.item_number,
            productData: formData,
          }),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Failed to update product");
        }

        alert("Product updated successfully");
        closeEditDialog();
      } else if (pendingAction === "delete" && selectedProduct) {
        const response = await fetch(`/api/admin/products`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            item_number: selectedProduct.item_number,
            password,
          }),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Failed to delete product");
        }

        alert("Product deleted successfully");
      }

      await fetchProducts();
      closePasswordDialog();
    } catch (error: unknown) {
      console.error("Error executing action:", error);
      const message = error instanceof Error ? error.message : "Operation failed";
      alert(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFieldChange = <K extends keyof ProductFormData>(
    field: K,
    value: ProductFormData[K] | null
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const toDecimalOrNull = (value: string) => (value ? value : null);

  return (
    <Stack spacing={4}>
      <Stack spacing={2}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }}>
        <TextField
          fullWidth
          placeholder="Search products..."
          value={searchTerm}
          onChange={(e) => handleSearch(e.target.value)}
          variant="outlined"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAdd}
        >
          Add Product
        </Button>
        </Stack>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }}>
          <FormControl size="small" sx={{ minWidth: 220 }}>
            <InputLabel id="product-filter-label">Filter</InputLabel>
            <Select
              labelId="product-filter-label"
              value={filter}
              label="Filter"
              onChange={(event) => setFilter(event.target.value)}
            >
              <MenuItem value="all">All products</MenuItem>
              <MenuItem value="low_stock">Low stock</MenuItem>
              <MenuItem value="missing_images">Missing images</MenuItem>
              <MenuItem value="inventory_unknown">Inventory not tracked</MenuItem>
              <MenuItem value="override_prices">Has override prices</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label="Low stock threshold"
            size="small"
            type="number"
            value={lowStockThreshold}
            onChange={(event) =>
              setLowStockThreshold(
                Math.max(0, Number(event.target.value || 0))
              )
            }
            disabled={filter !== "low_stock"}
            helperText={filter === "low_stock" ? "Applied to low stock filter" : "Select low stock filter to apply"}
          />
        </Stack>
      </Stack>

      <Paper variant="outlined">
        <TableContainer sx={{ maxHeight: 580 }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sortDirection={sortBy === "item_number" ? sortOrder : false}>
                  <TableSortLabel
                    active={sortBy === "item_number"}
                    direction={sortBy === "item_number" ? sortOrder : "asc"}
                    onClick={() => handleSort("item_number")}
                  >
                    Item Number
                  </TableSortLabel>
                </TableCell>
                <TableCell sortDirection={sortBy === "item_description" ? sortOrder : false}>
                  <TableSortLabel
                    active={sortBy === "item_description"}
                    direction={sortBy === "item_description" ? sortOrder : "asc"}
                    onClick={() => handleSort("item_description")}
                  >
                    Description
                  </TableSortLabel>
                </TableCell>
                <TableCell sortDirection={sortBy === "category_en" ? sortOrder : false}>
                  <TableSortLabel
                    active={sortBy === "category_en"}
                    direction={sortBy === "category_en" ? sortOrder : "asc"}
                    onClick={() => handleSort("category_en")}
                  >
                    Category
                  </TableSortLabel>
                </TableCell>
                <TableCell sortDirection={sortBy === "brand_en" ? sortOrder : false}>
                  <TableSortLabel
                    active={sortBy === "brand_en"}
                    direction={sortBy === "brand_en" ? sortOrder : "asc"}
                    onClick={() => handleSort("brand_en")}
                  >
                    Brand
                  </TableSortLabel>
                </TableCell>
                <TableCell align="right" sortDirection={sortBy === "selling_price" ? sortOrder : false}>
                  <TableSortLabel
                    active={sortBy === "selling_price"}
                    direction={sortBy === "selling_price" ? sortOrder : "asc"}
                    onClick={() => handleSort("selling_price")}
                  >
                    Price
                  </TableSortLabel>
                </TableCell>
                <TableCell align="right" sortDirection={sortBy === "inventory_qty" ? sortOrder : false}>
                  <TableSortLabel
                    active={sortBy === "inventory_qty"}
                    direction={sortBy === "inventory_qty" ? sortOrder : "asc"}
                    onClick={() => handleSort("inventory_qty")}
                  >
                    Inventory
                  </TableSortLabel>
                </TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    <Stack alignItems="center" spacing={1}>
                      <CircularProgress size={24} />
                      <Typography variant="body2" color="text.secondary">
                        Loading products...
                      </Typography>
                    </Stack>
                  </TableCell>
                </TableRow>
              ) : products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    <Typography variant="body2" color="text.secondary">
                      No products found
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                products.map((product) => (
                  <TableRow key={product.item_number}>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {product.item_number}
                    </TableCell>
                    <TableCell sx={{ maxWidth: 240 }}>
                      <Typography
                        variant="body2"
                        noWrap
                        sx={{ maxWidth: 240 }}
                      >
                        {product.item_description}
                      </Typography>
                    </TableCell>
                    <TableCell>{product.category_en || "-"}</TableCell>
                    <TableCell>{product.brand_en || "-"}</TableCell>
                    <TableCell align="right">
                      ${Number(product.selling_price).toFixed(2)}
                    </TableCell>
                    <TableCell align="right">
                      {product.inventory_qty ?? "-"}
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={1} justifyContent="center">
                        <IconButton
                          size="small"
                          onClick={() => handleEdit(product)}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDelete(product)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ md: "center" }}
        spacing={2}
      >
        <Typography variant="body2" color="text.secondary">
          Showing {offset + 1} to {Math.min(offset + limit, total)} of {total}{" "}
          products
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
            variant="outlined"
            startIcon={<ArrowBackIosNew fontSize="small" />}
            onClick={() => setOffset(Math.max(0, offset - limit))}
            disabled={offset === 0}
          >
            Previous
          </Button>
          <Button
            variant="outlined"
            endIcon={<ArrowForwardIos fontSize="small" />}
            onClick={() => setOffset(offset + limit)}
            disabled={offset + limit >= total}
          >
            Next
          </Button>
        </Stack>
      </Stack>

      <Dialog
        open={editDialogOpen}
        onClose={closeEditDialog}
        fullWidth
        maxWidth="lg"
      >
        <DialogTitle>
          {selectedProduct ? "Edit Product" : "Add New Product"}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3}>
            <Stack spacing={2}>
              <Typography variant="h6">Basic Information</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Item Number"
                    required
                    fullWidth
                    value={formData.item_number ?? ""}
                    onChange={(e) =>
                      handleFieldChange("item_number", e.target.value)
                    }
                    disabled={!!selectedProduct}
                    helperText={selectedProduct ? "Read-only" : undefined}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Item Description"
                    required
                    fullWidth
                    value={formData.item_description ?? ""}
                    onChange={(e) =>
                      handleFieldChange("item_description", e.target.value)
                    }
                  />
                </Grid>
              </Grid>
            </Stack>
            <Divider />
            <Stack spacing={2}>
              <Typography variant="h6">Inventory & Units</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 3 }}>
                  <TextField
                    label="Inventory Quantity"
                    type="number"
                    fullWidth
                    value={formData.inventory_qty ?? ""}
                    onChange={(e) =>
                      handleFieldChange(
                        "inventory_qty",
                        e.target.value ? parseInt(e.target.value, 10) : null
                      )
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <TextField
                    label="Stocking Unit"
                    fullWidth
                    value={formData.stocking_unit ?? ""}
                    onChange={(e) =>
                      handleFieldChange("stocking_unit", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <TextField
                    label="Selling Unit"
                    fullWidth
                    value={formData.selling_unit ?? ""}
                    onChange={(e) =>
                      handleFieldChange("selling_unit", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <TextField
                    label="Alt Selling Unit"
                    fullWidth
                    value={formData.alt_selling_unit ?? ""}
                    onChange={(e) =>
                      handleFieldChange("alt_selling_unit", e.target.value)
                    }
                  />
                </Grid>
              </Grid>
            </Stack>
            <Divider />
            <Stack spacing={2}>
              <Typography variant="h6">Pricing</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    label="Selling Price"
                    required
                    type="number"
                    fullWidth
                    InputProps={{ inputMode: "decimal" }}
                    value={formData.selling_price ?? ""}
                    onChange={(e) =>
                      handleFieldChange(
                        "selling_price",
                        e.target.value ? e.target.value : ""
                      )
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    label="Alt Selling Price"
                    type="number"
                    fullWidth
                    InputProps={{ inputMode: "decimal" }}
                    value={formData.alt_selling_price ?? ""}
                    onChange={(e) =>
                      handleFieldChange(
                        "alt_selling_price",
                        toDecimalOrNull(e.target.value)
                      )
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    label="Alt Factor"
                    type="number"
                    fullWidth
                    InputProps={{ inputMode: "decimal" }}
                    value={formData.alt_factor ?? ""}
                    onChange={(e) =>
                      handleFieldChange(
                        "alt_factor",
                        toDecimalOrNull(e.target.value)
                      )
                    }
                  />
                </Grid>
              </Grid>
            </Stack>
        <Divider />
        <Stack spacing={2}>
          <Typography variant="h6">Tax</Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth size="small">
                <InputLabel id="tax-status-label">Tax Status</InputLabel>
                <Select
                  labelId="tax-status-label"
                  label="Tax Status"
                  value={formData.tax_status ?? ""}
                  onChange={(event) => {
                    const value = event.target.value as string;
                    handleFieldChange("tax_status", value === "" ? null : value);
                  }}
                >
                  <MenuItem value="">Unspecified</MenuItem>
                  <MenuItem value="0">0 - Non-taxable</MenuItem>
                  <MenuItem value="1">1 - Taxable</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Stack>
            <Divider />
            <Stack spacing={2}>
              <Typography variant="h6">Descriptions</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    label="Description (EN)"
                    fullWidth
                    multiline
                    rows={3}
                    value={formData.desc_en ?? ""}
                    onChange={(e) =>
                      handleFieldChange("desc_en", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    label="Description (FR)"
                    fullWidth
                    multiline
                    rows={3}
                    value={formData.desc_fr ?? ""}
                    onChange={(e) =>
                      handleFieldChange("desc_fr", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    label="Description (ZH)"
                    fullWidth
                    multiline
                    rows={3}
                    value={formData.desc_zh ?? ""}
                    onChange={(e) =>
                      handleFieldChange("desc_zh", e.target.value)
                    }
                  />
                </Grid>
              </Grid>
            </Stack>
            <Divider />
            <Stack spacing={2}>
              <Typography variant="h6">Category</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Category Number"
                    fullWidth
                    value={formData.category_num ?? ""}
                    onChange={(e) =>
                      handleFieldChange("category_num", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Category (EN)"
                    fullWidth
                    value={formData.category_en ?? ""}
                    onChange={(e) =>
                      handleFieldChange("category_en", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Category (FR)"
                    fullWidth
                    value={formData.category_fr ?? ""}
                    onChange={(e) =>
                      handleFieldChange("category_fr", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Category (ZH)"
                    fullWidth
                    value={formData.category_zh ?? ""}
                    onChange={(e) =>
                      handleFieldChange("category_zh", e.target.value)
                    }
                  />
                </Grid>
              </Grid>
            </Stack>
            <Divider />
            <Stack spacing={2}>
              <Typography variant="h6">Marketing (English)</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Main (EN)"
                    fullWidth
                    value={formData.main_en ?? ""}
                    onChange={(e) =>
                      handleFieldChange("main_en", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Detail (EN)"
                    fullWidth
                    value={formData.detail_en ?? ""}
                    onChange={(e) =>
                      handleFieldChange("detail_en", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Brand (EN)"
                    fullWidth
                    value={formData.brand_en ?? ""}
                    onChange={(e) =>
                      handleFieldChange("brand_en", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Package Size (EN)"
                    fullWidth
                    value={formData.pkg_size_en ?? ""}
                    onChange={(e) =>
                      handleFieldChange("pkg_size_en", e.target.value)
                    }
                  />
                </Grid>
              </Grid>
            </Stack>
            <Divider />
            <Stack spacing={2}>
              <Typography variant="h6">Marketing (French)</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Main (FR)"
                    fullWidth
                    value={formData.main_fr ?? ""}
                    onChange={(e) =>
                      handleFieldChange("main_fr", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Detail (FR)"
                    fullWidth
                    value={formData.detail_fr ?? ""}
                    onChange={(e) =>
                      handleFieldChange("detail_fr", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Brand (FR)"
                    fullWidth
                    value={formData.brand_fr ?? ""}
                    onChange={(e) =>
                      handleFieldChange("brand_fr", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Package Size (FR)"
                    fullWidth
                    value={formData.pkg_size_fr ?? ""}
                    onChange={(e) =>
                      handleFieldChange("pkg_size_fr", e.target.value)
                    }
                  />
                </Grid>
              </Grid>
            </Stack>
            <Divider />
            <Stack spacing={2}>
              <Typography variant="h6">Marketing (Chinese)</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Main (ZH)"
                    fullWidth
                    value={formData.main_zh ?? ""}
                    onChange={(e) =>
                      handleFieldChange("main_zh", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Detail (ZH)"
                    fullWidth
                    value={formData.detail_zh ?? ""}
                    onChange={(e) =>
                      handleFieldChange("detail_zh", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Brand (ZH)"
                    fullWidth
                    value={formData.brand_zh ?? ""}
                    onChange={(e) =>
                      handleFieldChange("brand_zh", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Package Size (ZH)"
                    fullWidth
                    value={formData.pkg_size_zh ?? ""}
                    onChange={(e) =>
                      handleFieldChange("pkg_size_zh", e.target.value)
                    }
                  />
                </Grid>
              </Grid>
            </Stack>
            <Divider />
            <Stack spacing={2}>
              <Typography variant="h6">Images</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Photo File"
                    fullWidth
                    value={formData.photo_file ?? ""}
                    onChange={(e) =>
                      handleFieldChange("photo_file", e.target.value)
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    label="Thumbnail URL"
                    fullWidth
                    value={formData.thumb_url ?? ""}
                    onChange={(e) =>
                      handleFieldChange("thumb_url", e.target.value)
                    }
                  />
                </Grid>
              </Grid>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeEditDialog}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit}>
            {selectedProduct ? "Save Changes" : "Create Product"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteDialogOpen} onClose={closeDeleteDialog}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete product{" "}
            <strong>{selectedProduct?.item_number}</strong>? This action cannot
            be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDeleteDialog}>Cancel</Button>
          <Button color="error" onClick={confirmDelete}>
            Delete Product
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={passwordDialogOpen} onClose={closePasswordDialog}>
        <DialogTitle>Verify Password</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Please enter your password to confirm this action.
          </DialogContentText>
          <TextField
            margin="dense"
            label="Password"
            type="password"
            fullWidth
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                executeAction();
              }
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={closePasswordDialog}>Cancel</Button>
          <Button
            variant="contained"
            onClick={executeAction}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Processing..." : "Confirm"}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
