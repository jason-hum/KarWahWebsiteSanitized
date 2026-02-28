export const PRODUCT_REQUEST_URGENCIES = ["exploring", "soon", "recurring"] as const;
export type ProductRequestUrgency = (typeof PRODUCT_REQUEST_URGENCIES)[number];

export type ProductRequestPayload = {
  productName: string;
  quantity: string | null;
  urgency: ProductRequestUrgency | null;
  notes: string | null;
  searchQuery: string | null;
};

const PRODUCT_NAME_MIN = 2;
const PRODUCT_NAME_MAX = 120;
const QUANTITY_MAX = 120;
const NOTES_MAX = 2000;
const SEARCH_QUERY_MAX = 120;

type ProductRequestInput = Record<string, unknown> | null;

function normalizeOptionalText(value: unknown, maxLen: number) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

function normalizeRequiredText(value: unknown, minLen: number, maxLen: number) {
  if (typeof value !== "string") {
    throw new Error("invalid_type");
  }
  const trimmed = value.trim();
  if (trimmed.length < minLen || trimmed.length > maxLen) {
    throw new Error("invalid_length");
  }
  return trimmed;
}

function normalizeUrgency(value: unknown): ProductRequestUrgency | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return PRODUCT_REQUEST_URGENCIES.includes(trimmed as ProductRequestUrgency)
    ? (trimmed as ProductRequestUrgency)
    : null;
}

export function normalizeProductRequestPayload(raw: unknown): ProductRequestPayload {
  const input = (raw ?? null) as ProductRequestInput;
  if (!input || typeof input !== "object") {
    throw new Error("invalid_payload");
  }

  const productName = normalizeRequiredText(
    input.productName,
    PRODUCT_NAME_MIN,
    PRODUCT_NAME_MAX
  );

  return {
    productName,
    quantity: normalizeOptionalText(input.quantity, QUANTITY_MAX),
    urgency: normalizeUrgency(input.urgency),
    notes: normalizeOptionalText(input.notes, NOTES_MAX),
    searchQuery: normalizeOptionalText(input.searchQuery, SEARCH_QUERY_MAX),
  };
}

export { formatProductRequestEmail } from "@/lib/emails/product-request";
