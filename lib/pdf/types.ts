export type OrderPdfItem = {
  sku?: string | null;
  description: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
};

export type OrderPdfTotals = {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  totalAfterDiscount?: number;
};

export type OrderPdfData = {
  orderId: string;
  createdAt: string;
  status: string;
  currency: string;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  billingAddress?: string | null;
  comments?: string | null;
  customerName?: string | null;
  items: OrderPdfItem[];
  totals: OrderPdfTotals;
};
