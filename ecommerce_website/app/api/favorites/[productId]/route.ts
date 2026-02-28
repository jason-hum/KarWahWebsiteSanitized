import { NextRequest, NextResponse } from "next/server";
import { getAuth, isBuyerOrAdmin } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { getErrorMessages } from "@/lib/api/errors";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ productId: string }> }
) {
  const auth = await getAuth();
  const tErrors = await getErrorMessages();
  if (!auth || !isBuyerOrAdmin(auth.role)) {
    return NextResponse.json({ error: tErrors("unauthorized") }, { status: 401 });
  }

  const { productId } = await context.params;
  if (!productId) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }

  const product = await prisma.product.findUnique({
    where: { item_number: productId },
  });
  if (!product) {
    return NextResponse.json({ error: tErrors("not_found") }, { status: 404 });
  }

  await prisma.favorite.upsert({
    where: {
      userId_productId: { userId: auth.id, productId },
    },
    update: {},
    create: {
      userId: auth.id,
      productId,
    },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ productId: string }> }
) {
  const auth = await getAuth();
  const tErrors = await getErrorMessages();
  if (!auth || !isBuyerOrAdmin(auth.role)) {
    return NextResponse.json({ error: tErrors("unauthorized") }, { status: 401 });
  }

  const { productId } = await context.params;
  if (!productId) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }

  await prisma.favorite.deleteMany({
    where: {
      userId: auth.id,
      productId,
    },
  });

  return NextResponse.json({ ok: true });
}

