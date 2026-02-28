import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getCategoriesWithNumbers } from "@/lib/products";

function buildImageIndex(files: string[]) {
  const byPrefix = new Map<string, string>();

  for (const file of files) {
    if (!file.toLowerCase().endsWith(".png")) {
      continue;
    }

    const prefixMatch = path.basename(file).match(/^(\d{2})/);
    if (!prefixMatch) {
      continue;
    }

    const prefix = prefixMatch[1];
    if (!byPrefix.has(prefix)) {
      byPrefix.set(prefix, file);
    }
  }

  return byPrefix;
}

function pickImageForCategory(
  category: {
    category_num: string | null;
  },
  imageIndex: Map<string, string>
) {
  const rawNum = category.category_num?.trim();
  if (!rawNum) {
    return null;
  }

  const parsed = Number.parseInt(rawNum, 10);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  const prefix = String(parsed).padStart(2, "0");
  const file = imageIndex.get(prefix);
  if (!file) {
    return null;
  }

  return `/categories/${file}`;
}

export async function GET() {
  try {
    const categories = await getCategoriesWithNumbers();
    const categoriesDir = path.join(process.cwd(), "public", "categories");
    const files = fs.existsSync(categoriesDir) ? fs.readdirSync(categoriesDir) : [];
    const imageIndex = buildImageIndex(files);

    const payload = categories.map((category) => ({
      ...category,
      image: pickImageForCategory(category, imageIndex) ?? "/no_image_found.png",
    }));

    return NextResponse.json({ categories: payload });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return NextResponse.json({ categories: [] }, { status: 500 });
  }
}
