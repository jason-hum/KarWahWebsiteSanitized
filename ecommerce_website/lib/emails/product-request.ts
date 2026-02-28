import "server-only";

import type { ProductRequestUrgency } from "@/lib/product-request";

import { withStandardFooter } from "./format";

function sanitizeSingleLine(value: string) {
  return value.replace(/[\r\n]/g, " ").trim();
}

function formatUrgency(urgency: ProductRequestUrgency | null | undefined) {
  switch (urgency) {
    case "exploring":
      return "Just exploring";
    case "soon":
      return "Needed soon";
    case "recurring":
      return "Recurring order";
    default:
      return null;
  }
}

export function formatProductRequestEmail(params: {
  customerName: string;
  customerId: string;
  userName: string;
  userEmail: string;
  productName: string;
  quantity?: string | null;
  urgency?: ProductRequestUrgency | null;
  notes?: string | null;
  searchQuery?: string | null;
  timestamp?: string;
}) {
  const dash = "—";
  const customerName = sanitizeSingleLine(params.customerName) || "Customer";
  const userName = sanitizeSingleLine(params.userName) || params.userEmail;
  const subject = sanitizeSingleLine(`Product request — ${customerName}`).slice(0, 120);
  const urgencyLabel = formatUrgency(params.urgency) ?? dash;
  const timestamp = params.timestamp ?? new Date().toISOString();

  const lines = [
    `Customer: ${customerName} (${params.customerId})`,
    `Requester: ${userName} <${params.userEmail}>`,
    `Product: ${params.productName}`,
    `Quantity/format: ${params.quantity || dash}`,
    `Urgency: ${urgencyLabel}`,
    `Notes: ${params.notes || dash}`,
    `Search query: ${params.searchQuery || dash}`,
    `Time: ${timestamp}`,
  ];

  const text = withStandardFooter(lines).join("\n");

  return { subject, text };
}

export function buildProductRequestConfirmationEmail(params: {
  userName: string;
  productName: string;
  quantity?: string | null;
  urgency?: ProductRequestUrgency | null;
  notes?: string | null;
  searchQuery?: string | null;
}) {
  const dash = "-";
  const name = sanitizeSingleLine(params.userName || "there");
  const subject = "We received your product request";
  const urgencyLabel = formatUrgency(params.urgency) ?? dash;

  const lines = [
    `Hi ${name},`,
    "",
    "Thanks for your product request. Here is a copy of what we received:",
    "",
    `Product: ${params.productName}`,
    `Quantity/format: ${params.quantity || dash}`,
    `Urgency: ${urgencyLabel}`,
    `Notes: ${params.notes || dash}`,
    `Search query: ${params.searchQuery || dash}`,
    "",
    "We will follow up shortly.",
  ];

  const text = withStandardFooter(lines).join("\n");

  return { subject, text };
}
