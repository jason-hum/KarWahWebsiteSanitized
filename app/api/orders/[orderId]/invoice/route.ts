import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import {
  buildOrderInvoiceBuffer,
  mapPrismaOrderToPdfData,
} from "@/lib/pdf/orderInvoice";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const auth = await getAuth();

  if (!auth || auth.role !== "BUYER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!auth.customerId) {
    return NextResponse.json(
      { error: "Customer not associated with user" },
      { status: 400 }
    );
  }

  const { orderId } = await params;
  if (!orderId) {
    return NextResponse.json({ error: "Order id is required" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId, customerId: auth.customerId },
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
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const payload = mapPrismaOrderToPdfData(order);
  if (!payload) {
    return NextResponse.json({ error: "Unable to build invoice" }, { status: 500 });
  }

  const pdfBuffer = await buildOrderInvoiceBuffer(payload);

  return new NextResponse(pdfBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="order-${orderId}.pdf"`,
    },
  });
}
