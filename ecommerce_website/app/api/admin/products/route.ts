import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { invalidateProductsCache } from "@/lib/products";
import * as argon2 from "argon2";
import type { Prisma } from "@prisma/client";

const PRODUCTS_CACHE_TTL_MS = 30_000;
const productsCache = new Map<
  string,
  { expiresAt: number; payload: unknown }
>();

function buildCacheKey(searchParams: URLSearchParams) {
  const sorted = new URLSearchParams(
    Array.from(searchParams.entries()).sort(([a], [b]) =>
      a.localeCompare(b)
    )
  );
  return sorted.toString();
}

function getCachedProducts(searchParams: URLSearchParams) {
  const key = buildCacheKey(searchParams);
  const cached = productsCache.get(key);
  if (!cached) return null;
  if (Date.now() > cached.expiresAt) {
    productsCache.delete(key);
    return null;
  }
  return cached.payload;
}

function setCachedProducts(searchParams: URLSearchParams, payload: unknown) {
  const key = buildCacheKey(searchParams);
  productsCache.set(key, {
    expiresAt: Date.now() + PRODUCTS_CACHE_TTL_MS,
    payload,
  });
}

function clearProductsCache() {
  productsCache.clear();
  // Also invalidate the global Next.js cache
  invalidateProductsCache();
}

// GET all products (for admin viewing)
export async function GET(req: Request) {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const cached = getCachedProducts(searchParams);
    if (cached) {
      return NextResponse.json(cached);
    }
    const limit = parseInt(searchParams.get("limit") ?? "100");
    const offset = parseInt(searchParams.get("offset") ?? "0");
    const search = searchParams.get("search");
    const filter = searchParams.get("filter");
    const sortBy = searchParams.get("sortBy") ?? "item_number";
    const sortOrderRaw = searchParams.get("sortOrder") ?? "asc";
    const sortOrder = sortOrderRaw === "desc" ? "desc" : "asc";
    const lowStockThresholdRaw = Number(
      searchParams.get("lowStockThreshold") ?? "10"
    );
    const lowStockThreshold = Number.isNaN(lowStockThresholdRaw)
      ? 10
      : Math.max(0, lowStockThresholdRaw);

    const where: Prisma.ProductWhereInput = {};

    if (search) {
      where.OR = [
        { item_number: { contains: search, mode: "insensitive" } },
        { item_description: { contains: search, mode: "insensitive" } },
        { desc_en: { contains: search, mode: "insensitive" } },
        { brand_en: { contains: search, mode: "insensitive" } },
      ];
    }

    if (filter === "low_stock") {
      where.inventory_qty = { lte: lowStockThreshold, gt: 0 };
    }
    if (filter === "missing_images") {
      where.photo_file = null;
      where.images = { none: {} };
    }
    if (filter === "inventory_unknown") {
      where.inventory_qty = null;
    }
    if (filter === "override_prices") {
      where.overridePrices = { some: {} };
    }

    const orderByMap: Record<string, Prisma.ProductOrderByWithRelationInput> = {
      item_number: { item_number: sortOrder },
      item_description: { item_description: sortOrder },
      category_en: { category_en: sortOrder },
      brand_en: { brand_en: sortOrder },
      selling_price: { selling_price: sortOrder },
      inventory_qty: { inventory_qty: sortOrder },
    };
    const orderBy =
      orderByMap[sortBy] ?? orderByMap.item_number;

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        take: limit,
        skip: offset,
      }),
      prisma.product.count({ where }),
    ]);

    const payload = {
      products,
      total,
      limit,
      offset,
    };
    setCachedProducts(searchParams, payload);
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

// POST - Create a new product (requires password)
export async function POST(req: Request) {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { password, productData } = body;

    // Verify password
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
      return NextResponse.json(
        { error: "Invalid password" },
        { status: 401 }
      );
    }

    // Validate required fields
    if (!productData.item_number || !productData.item_description) {
      return NextResponse.json(
        { error: "item_number and item_description are required" },
        { status: 400 }
      );
    }

    // Check if product already exists
    const existing = await prisma.product.findUnique({
      where: { item_number: productData.item_number },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Product with this item_number already exists" },
        { status: 400 }
      );
    }

    // Create product
    const product = await prisma.product.create({
      data: {
        item_number: productData.item_number,
        item_description: productData.item_description,
        inventory_qty: productData.inventory_qty ?? null,
        stocking_unit: productData.stocking_unit ?? null,
        selling_unit: productData.selling_unit ?? null,
        alt_selling_unit: productData.alt_selling_unit ?? null,
        selling_price: productData.selling_price,
        alt_selling_price: productData.alt_selling_price ?? null,
        alt_factor: productData.alt_factor ?? null,
        desc_en: productData.desc_en ?? null,
        desc_fr: productData.desc_fr ?? null,
        desc_zh: productData.desc_zh ?? null,
        category_num: productData.category_num ?? null,
        category_en: productData.category_en ?? null,
        category_fr: productData.category_fr ?? null,
        category_zh: productData.category_zh ?? null,
        main_en: productData.main_en ?? null,
        detail_en: productData.detail_en ?? null,
        brand_en: productData.brand_en ?? null,
        pkg_size_en: productData.pkg_size_en ?? null,
        main_fr: productData.main_fr ?? null,
        detail_fr: productData.detail_fr ?? null,
        brand_fr: productData.brand_fr ?? null,
        pkg_size_fr: productData.pkg_size_fr ?? null,
        main_zh: productData.main_zh ?? null,
        detail_zh: productData.detail_zh ?? null,
        brand_zh: productData.brand_zh ?? null,
        pkg_size_zh: productData.pkg_size_zh ?? null,
        photo_file: productData.photo_file ?? null,
        thumb_url: productData.thumb_url ?? "/thumbs/no_image_found.webp",
      },
    });

    clearProductsCache();
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("Error creating product:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}

// PUT - Update a product (requires password)
export async function PUT(req: Request) {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { password, item_number, productData } = body;

    // Verify password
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
      return NextResponse.json(
        { error: "Invalid password" },
        { status: 401 }
      );
    }

    // Check if product exists
    const existing = await prisma.product.findUnique({
      where: { item_number },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    // Prepare update data (exclude createdAt, updatedAt, and id fields)
    const updateData: Prisma.ProductUpdateInput = {};

    // Only update fields that are provided
    if (productData.item_description !== undefined)
      updateData.item_description = productData.item_description;
    if (productData.inventory_qty !== undefined)
      updateData.inventory_qty = productData.inventory_qty;
    if (productData.stocking_unit !== undefined)
      updateData.stocking_unit = productData.stocking_unit;
    if (productData.selling_unit !== undefined)
      updateData.selling_unit = productData.selling_unit;
    if (productData.alt_selling_unit !== undefined)
      updateData.alt_selling_unit = productData.alt_selling_unit;
    if (productData.selling_price !== undefined)
      updateData.selling_price = productData.selling_price;
    if (productData.alt_selling_price !== undefined)
      updateData.alt_selling_price = productData.alt_selling_price;
    if (productData.alt_factor !== undefined)
      updateData.alt_factor = productData.alt_factor;
    if (productData.desc_en !== undefined) updateData.desc_en = productData.desc_en;
    if (productData.desc_fr !== undefined) updateData.desc_fr = productData.desc_fr;
    if (productData.desc_zh !== undefined) updateData.desc_zh = productData.desc_zh;
    if (productData.category_num !== undefined)
      updateData.category_num = productData.category_num;
    if (productData.category_en !== undefined)
      updateData.category_en = productData.category_en;
    if (productData.category_fr !== undefined)
      updateData.category_fr = productData.category_fr;
    if (productData.category_zh !== undefined)
      updateData.category_zh = productData.category_zh;
    if (productData.main_en !== undefined) updateData.main_en = productData.main_en;
    if (productData.detail_en !== undefined) updateData.detail_en = productData.detail_en;
    if (productData.brand_en !== undefined) updateData.brand_en = productData.brand_en;
    if (productData.pkg_size_en !== undefined)
      updateData.pkg_size_en = productData.pkg_size_en;
    if (productData.main_fr !== undefined) updateData.main_fr = productData.main_fr;
    if (productData.detail_fr !== undefined) updateData.detail_fr = productData.detail_fr;
    if (productData.brand_fr !== undefined) updateData.brand_fr = productData.brand_fr;
    if (productData.pkg_size_fr !== undefined)
      updateData.pkg_size_fr = productData.pkg_size_fr;
    if (productData.main_zh !== undefined) updateData.main_zh = productData.main_zh;
    if (productData.detail_zh !== undefined) updateData.detail_zh = productData.detail_zh;
    if (productData.brand_zh !== undefined) updateData.brand_zh = productData.brand_zh;
    if (productData.pkg_size_zh !== undefined)
      updateData.pkg_size_zh = productData.pkg_size_zh;
    if (productData.photo_file !== undefined)
      updateData.photo_file = productData.photo_file;
    if (productData.thumb_url !== undefined)
      updateData.thumb_url = productData.thumb_url;

    // Update product
    const product = await prisma.product.update({
      where: { item_number },
      data: updateData,
    });

    clearProductsCache();
    return NextResponse.json({ product });
  } catch (error) {
    console.error("Error updating product:", error);
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 500 }
    );
  }
}

// DELETE - Delete a product (requires password)
export async function DELETE(req: Request) {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const item_number = body?.item_number;
    const password = body?.password;

    if (!item_number || !password) {
      return NextResponse.json(
        { error: "item_number and password are required" },
        { status: 400 }
      );
    }

    // Verify password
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
      return NextResponse.json(
        { error: "Invalid password" },
        { status: 401 }
      );
    }

    // Check if product exists
    const existing = await prisma.product.findUnique({
      where: { item_number },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    // Delete product
    await prisma.product.delete({
      where: { item_number },
    });

    clearProductsCache();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting product:", error);
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 }
    );
  }
}
