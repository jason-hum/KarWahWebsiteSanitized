import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import {
  buildOrdersBatchInvoiceBuffer,
  mapPrismaOrderToPdfData,
} from "@/lib/pdf/orderInvoice";

export async function POST(req: Request) {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const orderIds: string[] = Array.isArray(body?.orderIds)
    ? body.orderIds.filter(
        (id: unknown): id is string => typeof id === "string" && id.trim() !== ""
      )
    : [];

  if (!orderIds.length) {
    return NextResponse.json(
      { error: "At least one order ID is required" },
      { status: 400 }
    );
  }

  const orders = await prisma.order.findMany({
    where: {
      id: { in: orderIds },
    },
    include: {
      customer: true,
      items: true,
      user: {
        select: {
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (!orders.length) {
    return NextResponse.json({ error: "No matching orders found" }, { status: 404 });
  }

  const orderMap = new Map<string, typeof orders[number]>();
  orders.forEach((order) => orderMap.set(order.id, order));

  const orderedList = orderIds
    .map((id) => orderMap.get(id))
    .filter((order): order is typeof orders[number] => Boolean(order));

  if (!orderedList.length) {
    return NextResponse.json(
      { error: "Selected orders are unavailable" },
      { status: 404 }
    );
  }

  const pdfPayloads = orderedList.map((order) => mapPrismaOrderToPdfData(order));
  const pdfBuffer = await buildOrdersBatchInvoiceBuffer(pdfPayloads);

  return new NextResponse(pdfBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="orders-batch.pdf"`,
    },
  });
}
