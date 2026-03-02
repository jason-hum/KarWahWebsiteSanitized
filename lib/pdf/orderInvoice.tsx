import React from "react";
import { renderToStream } from "@react-pdf/renderer";
import type { Order, OrderItem } from "@prisma/client";
import InvoiceDocument from "@/lib/pdf/InvoiceDocument";
import type { OrderPdfData } from "@/lib/pdf/types";

const streamToBuffer = (stream: NodeJS.ReadableStream) =>
  new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", (error) => reject(error));
  });

const ensureReactPdfInternals = () => {
  const secretKey = "__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED";
  const reactWithSecrets = React as typeof React & { [key: string]: unknown };

  if (!reactWithSecrets[secretKey]) {
    reactWithSecrets[secretKey] = {};
  }
};

const renderDocumentStream = (orders: OrderPdfData[]) => {
  // react-pdf's reconciler expects React's secret internals, which were removed in React 19.
  ensureReactPdfInternals();
  return renderToStream(<InvoiceDocument orders={orders} />);
};

export const buildOrderInvoiceBuffer = async (order: OrderPdfData) => {
  const stream = await renderDocumentStream([order]);
  return streamToBuffer(stream);
};

export const buildOrdersBatchInvoiceBuffer = async (orders: OrderPdfData[]) => {
  const stream = await renderDocumentStream(orders);
  return streamToBuffer(stream);
};

export type OrderWithRelations = Order & {
  customer?: { name: string | null } | null;
  user?: { name: string | null; email: string | null } | null;
  items: OrderItem[];
};

export const mapPrismaOrderToPdfData = (order: OrderWithRelations): OrderPdfData => {
  const descriptionForItem = (item: OrderItem) => {
    const pieces = [item.name_en, item.sku].filter(Boolean);
    return pieces.join(" · ") || "Item";
  };

  return {
    orderId: order.id,
    createdAt: order.createdAt.toISOString(),
    status: order.status,
    currency: order.currency,
    contactName: order.contactName,
    contactEmail: order.contactEmail ?? order.user?.email ?? null,
    contactPhone: order.contactPhone,
    billingAddress: order.billingAddress,
    comments: order.notes,
    customerName: order.customer?.name ?? order.user?.name ?? null,
    items: order.items.map((item) => ({
      sku: item.sku,
      description: descriptionForItem(item),
      qty: item.qty,
      unitPrice: item.unitPrice,
      lineTotal: item.unitPrice * item.qty,
    })),
    totals: {
      subtotal: order.subtotal,
      discount: order.discount,
      tax: order.tax,
      total: order.total,
      totalAfterDiscount: order.total,
    },
  };
};
