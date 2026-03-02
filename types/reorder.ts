/**
 * Types for reorder functionality
 */

export type ReorderLineStatus = "unchanged" | "changed" | "unavailable";

export interface ReorderLine {
  productId: string;
  qty: number;
  status: ReorderLineStatus;
  reasons: string[]; // Machine-readable codes like "price_changed", "product_deleted", "out_of_stock"
  historicalUnitPrice: number; // From OrderItem.unitPrice (cents)
  currentUnitPrice: number | null; // Current computed price (cents), null if unavailable
  name: {
    en: string;
    fr: string;
    zh: string;
  };
  currentUom: string | null; // From Product.selling_unit
  historicalSkuLabel: string; // From OrderItem.sku
  inventoryQty: number | null; // Product.inventory_qty
}

export interface ReorderPreviewResponse {
  orderId: string;
  lines: ReorderLine[];
}

export interface ReorderCommitRequest {
  orderId: string;
  acceptedProductIds: string[];
  mode?: "merge" | "replace";
}

export interface ReorderCommitResponse {
  cartId: string;
  addedCount: number;
  skipped: Array<{
    productId: string;
    reason: string;
  }>;
}

