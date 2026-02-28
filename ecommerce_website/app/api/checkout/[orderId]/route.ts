import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";

async function getErrorMessages() {
  const headerList = await headers();
  const raw =
    headerList.get("x-locale") ??
    headerList.get("x-current-locale") ??
    headerList.get("accept-language");

  const locale = raw?.split(",")[0]?.split("-")[0] || "en";
  return getTranslations({ locale, namespace: "errors" });
}

export async function GET(_req: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const auth = await getAuth();
  const tErrors = await getErrorMessages();

  if (!auth || auth.role !== "BUYER") {
    return NextResponse.json({ error: tErrors("unauthorized") }, { status: 401 });
  }

  const { orderId } = await params;
  if (!orderId) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order || order.userId !== auth.id) {
    return NextResponse.json({ error: tErrors("not_found") }, { status: 404 });
  }

  return NextResponse.json({
    orderId: order.id,
    status: order.status,
    currency: order.currency,
    totals: {
      subtotalCents: order.subtotal,
      discountCents: order.discount,
      taxCents: order.tax,
      totalCents: order.total,
      totalAfterDiscount: order.total,
    },
    contact: {
      name: order.contactName,
      email: order.contactEmail,
      phone: order.contactPhone,
      billingAddress: order.billingAddress,
      notes: order.notes,
    },
    items: order.items.map((it) => ({
      id: it.id,
      sku: it.sku ?? it.productId,
      productId: it.productId,
      qty: it.qty,
      unitPrice: it.unitPrice,
      lineTotal: it.unitPrice * it.qty,
      name_en: it.name_en,
      name_fr: it.name_fr,
      name_zh: it.name_zh,
    })),
  });
}

