import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import * as argon2 from "argon2";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { clearCustomersCache } from "../cache";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { customerId } = await params;

    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        users: true,
        orders: {
          orderBy: {
            createdAt: "desc",
          },
          take: 10,
        },
        priceGroup: true,
      },
    });

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ customer });
  } catch (error) {
    console.error("Error fetching customer:", error);
    return NextResponse.json(
      { error: "Failed to fetch customer" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { customerId } = await params;
    const data = await req.json();

    // Validate and sanitize input
    const updateData: Prisma.CustomerUncheckedUpdateInput = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.kw_customer_id !== undefined) {
      updateData.kw_customer_id = data.kw_customer_id
        ? parseInt(data.kw_customer_id)
        : null;
    }
    if (data.priceGroupCode !== undefined) {
      updateData.priceGroupCode = data.priceGroupCode || null;
    }
    if (data.percent_bp !== undefined) {
      updateData.percent_bp = data.percent_bp ? parseInt(data.percent_bp) : null;
    }
    if (data.absolute_off_cents !== undefined) {
      updateData.absolute_off_cents = data.absolute_off_cents
        ? parseInt(data.absolute_off_cents)
        : null;
    }
    if (data.creditLimitCents !== undefined) {
      updateData.creditLimitCents = data.creditLimitCents
        ? parseInt(data.creditLimitCents)
        : null;
    }
    if (data.netDays !== undefined) {
      updateData.netDays = data.netDays ? parseInt(data.netDays) : null;
    }
    if (data.isActive !== undefined) {
      updateData.isActive = data.isActive;
    }
    if (data.controlAccount !== undefined) {
      updateData.controlAccount = data.controlAccount || null;
    }
    if (data.termsCode !== undefined) {
      updateData.termsCode = data.termsCode || null;
    }
    if (data.name1 !== undefined) {
      updateData.name1 = data.name1 || null;
    }
    if (data.name2 !== undefined) {
      updateData.name2 = data.name2 || null;
    }
    if (data.street1 !== undefined) {
      updateData.street1 = data.street1 || null;
    }
    if (data.city !== undefined) {
      updateData.city = data.city || null;
    }
    if (data.state !== undefined) {
      updateData.state = data.state || null;
    }
    if (data.country !== undefined) {
      updateData.country = data.country || null;
    }
    if (data.zipPostalCode !== undefined) {
      updateData.zipPostalCode = data.zipPostalCode || null;
    }
    if (data.telephone !== undefined) {
      updateData.telephone = data.telephone || null;
    }
    if (data.fax !== undefined) {
      updateData.fax = data.fax || null;
    }
    if (data.contactName !== undefined) {
      updateData.contactName = data.contactName || null;
    }
    if (data.contactEmail !== undefined) {
      updateData.contactEmail = data.contactEmail || null;
    }
    if (data.salesperson !== undefined) {
      updateData.salesperson = data.salesperson || null;
    }
    if (data.reportGroup !== undefined) {
      updateData.reportGroup = data.reportGroup || null;
    }
    if (data.territory !== undefined) {
      updateData.territory = data.territory || null;
    }

    const customer = await prisma.customer.update({
      where: { id: customerId },
      data: updateData,
      include: {
        users: true,
        priceGroup: true,
      },
    });

    clearCustomersCache();
    return NextResponse.json({ customer });
  } catch (error) {
    console.error("Error updating customer:", error);
    return NextResponse.json(
      { error: "Failed to update customer" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { customerId } = await params;
    const body = await req.json();
    const password = body?.password;

    if (!password) {
      return NextResponse.json(
        { error: "Password is required" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: auth.id },
      select: { passwordHash: true },
    });

    if (!user?.passwordHash) {
      return NextResponse.json(
        { error: "User password not found" },
        { status: 400 }
      );
    }

    const passwordValid = await argon2.verify(user.passwordHash, password);
    if (!passwordValid) {
      return NextResponse.json({ error: "Invalid password" }, { status: 401 });
    }

    // Check if customer has orders
    const orderCount = await prisma.order.count({
      where: { customerId },
    });

    if (orderCount > 0) {
      return NextResponse.json(
        {
          error: "Cannot delete customer with existing orders",
        },
        { status: 400 }
      );
    }

    await prisma.customer.delete({
      where: { id: customerId },
    });

    clearCustomersCache();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting customer:", error);
    return NextResponse.json(
      { error: "Failed to delete customer" },
      { status: 500 }
    );
  }
}
