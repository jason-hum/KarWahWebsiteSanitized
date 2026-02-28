import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const auth = await getAuth();

  if (!auth) {
    return NextResponse.json({ authenticated: false });
  }

  const user = await prisma.user.findUnique({
    where: { id: auth.id },
    select: {
      name: true,
      email: true,
      customer: { select: { name: true } },
    },
  });

  if (!user) {
    return NextResponse.json({ authenticated: false });
  }

  const lastOrder = await prisma.order.findFirst({
    where: { userId: auth.id },
    orderBy: { createdAt: "desc" },
    select: {
      contactName: true,
      contactEmail: true,
      contactPhone: true,
    },
  });

  const name =
    user.name && user.name !== "Guest"
      ? user.name
      : lastOrder?.contactName ?? user.name ?? "";
  const email = user.email ?? lastOrder?.contactEmail ?? "";
  const phone = lastOrder?.contactPhone ?? "";
  const company = user.customer?.name ?? "";

  return NextResponse.json({
    authenticated: true,
    profile: {
      name,
      email,
      phone,
      company,
    },
  });
}
