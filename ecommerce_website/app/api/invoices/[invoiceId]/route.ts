import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ invoiceId: string }> }
) {
  const auth = await getAuth();

  if (!auth || auth.role !== "BUYER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { invoiceId } = await params;

    // Fetch the order (treating it as an invoice)
    const order = await prisma.order.findUnique({
      where: {
        id: invoiceId,
        userId: auth.id,
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                item_number: true,
                desc_en: true,
                desc_fr: true,
                desc_zh: true,
                brand_en: true,
                brand_fr: true,
                brand_zh: true,
              },
            },
          },
        },
        customer: {
          select: {
            name: true,
            address: true,
            netDays: true,
          },
        },
        promoRedemptions: {
          include: {
            promo: {
              select: {
                code: true,
                type: true,
                value: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const dueDate = new Date(order.createdAt);
    const netDays = order.customer?.netDays || 30;
    dueDate.setDate(dueDate.getDate() + netDays);

    const isPaid = order.status === "FULFILLED";
    const isOverdue = !isPaid && new Date() > dueDate;

    const invoice = {
      id: order.id,
      invoiceNumber: `INV-${order.id.slice(0, 8).toUpperCase()}`,
      orderIds: [order.id],
      createdAt: order.createdAt,
      dueDate: dueDate.toISOString(),
      subtotal: order.subtotal,
      tax: order.tax,
      discount: order.discount,
      total: order.total,
      amountPaid: isPaid ? order.total : 0,
      amountDue: isPaid ? 0 : order.total,
      status: isPaid ? "PAID" : isOverdue ? "OVERDUE" : "UNPAID",
      paymentMethod: order.paymentMethod,
      currency: order.currency,
      contactName: order.contactName,
      contactEmail: order.contactEmail,
      contactPhone: order.contactPhone,
      billingAddress: order.billingAddress,
      notes: order.notes,
      items: order.items,
      customer: order.customer,
      promoRedemptions: order.promoRedemptions,
    };

    return NextResponse.json({ invoice });
  } catch (error) {
    console.error("Error fetching invoice:", error);
    return NextResponse.json(
      { error: "Failed to fetch invoice" },
      { status: 500 }
    );
  }
}

/**
 * POST - Mark invoice as paid or update payment status
 * This is a placeholder for future payment processing functionality
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ invoiceId: string }> }
) {
  const auth = await getAuth();

  if (!auth || auth.role !== "BUYER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { invoiceId } = await params;
    const { action } = await req.json();

    // Verify order belongs to user
    const order = await prisma.order.findUnique({
      where: {
        id: invoiceId,
        userId: auth.id,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    // Handle different payment actions
    if (action === "mark_as_paid") {
      // This would be called after payment gateway confirmation
      // For now, just update the order status
      const updated = await prisma.order.update({
        where: { id: invoiceId },
        data: {
          status: "FULFILLED",
          updatedAt: new Date(),
        },
      });

      return NextResponse.json({
        success: true,
        message: "Invoice marked as paid",
        invoice: updated,
      });
    }

    return NextResponse.json(
      { error: "Invalid action" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error updating invoice:", error);
    return NextResponse.json(
      { error: "Failed to update invoice" },
      { status: 500 }
    );
  }
}
