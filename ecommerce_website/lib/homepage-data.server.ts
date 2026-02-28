import { cache } from "react";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getPublicUrl } from "@/lib/supabase.public";
import { stripHtmlToText } from "@/lib/blog";
import { env } from "@/lib/env";
import { getCategoriesWithNumbers } from "@/lib/products";

export type Brand = { src: string; alt: string };

export type CategoryTile = {
  category_en: string | null;
  category_fr: string | null;
  category_zh: string | null;
  category_num: string | null;
  image: string;
};

export type BlogItem = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string | null;
  coverImageUrl?: string | null;
};

/**
 * Fetch brands from the public/brands directory
 * Cached per request
 */
export const getBrands = cache(async (): Promise<Brand[]> => {
  try {
    const brandsDir = path.join(process.cwd(), "public", "brands");

    if (!fs.existsSync(brandsDir)) {
      return [];
    }

    const files = fs.readdirSync(brandsDir);
    const imageExtensions = [".jpg", ".jpeg", ".png", ".svg", ".webp"];
    
    const brands = files
      .filter((file) => {
        const ext = path.extname(file).toLowerCase();
        return imageExtensions.includes(ext);
      })
      .map((file) => {
        const name = path.parse(file).name;
        return {
          src: `/brands/${file}`,
          alt: name.replace(/[-_]/g, " "),
        };
      })
      .sort((a, b) => a.alt.localeCompare(b.alt));

    return brands;
  } catch (error) {
    console.error("Error reading brands directory:", error);
    return [];
  }
});

/**
 * Build image index for categories
 */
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

/**
 * Pick image for category based on category number
 */
function pickImageForCategory(
  category: { category_num: string | null },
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

/**
 * Fetch categories with images
 * Cached per request
 */
export const getCategoriesForHomepage = cache(async (): Promise<CategoryTile[]> => {
  try {
    const categories = await getCategoriesWithNumbers();
    const categoriesDir = path.join(process.cwd(), "public", "categories");
    const files = fs.existsSync(categoriesDir)
      ? fs.readdirSync(categoriesDir)
      : [];
    const imageIndex = buildImageIndex(files);

    const payload = categories.map((category) => ({
      ...category,
      image: pickImageForCategory(category, imageIndex) ?? "/no_image_found.png",
    }));

    return payload;
  } catch (error) {
    console.error("Error fetching categories:", error);
    return [];
  }
});

/**
 * Fetch blogs for homepage
 * Cached per request
 */
export const getBlogs = cache(
  async (params: { limit: number; locale: string }): Promise<BlogItem[]> => {
    try {
      const { limit, locale } = params;
      const safeLimit = Math.max(1, Math.min(limit, 12));
      const now = new Date();

      const blogs = await prisma.blog.findMany({
        where: { status: "PUBLISHED", publishedAt: { lte: now } },
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        take: safeLimit,
        select: {
          id: true,
          slug: true,
          publishedAt: true,
          coverImageKey: true,
          titleEn: true,
          titleFr: true,
          titleZh: true,
          excerptEn: true,
          excerptFr: true,
          excerptZh: true,
          bodyEnHtml: true,
          bodyFrHtml: true,
          bodyZhHtml: true,
        },
      });

      const items = blogs.map((blog) => {
        const baseTitle = blog.titleEn ?? "";
        const baseExcerpt = blog.excerptEn ?? null;
        const baseBody = blog.bodyEnHtml ?? "";
        const title =
          locale === "fr"
            ? blog.titleFr || baseTitle
            : locale === "zh"
              ? blog.titleZh || baseTitle
              : baseTitle;
        const excerpt =
          locale === "fr"
            ? blog.excerptFr || baseExcerpt
            : locale === "zh"
              ? blog.excerptZh || baseExcerpt
              : baseExcerpt;
        const body =
          locale === "fr"
            ? blog.bodyFrHtml || baseBody
            : locale === "zh"
              ? blog.bodyZhHtml || baseBody
              : baseBody;
        const snippet = excerpt || stripHtmlToText(body).slice(0, 160);
        return {
          id: blog.id,
          slug: blog.slug,
          title,
          excerpt: snippet,
          publishedAt: blog.publishedAt ? blog.publishedAt.toISOString() : null,
          coverImageUrl: blog.coverImageKey
            ? getPublicUrl(env.STORAGE_BUCKET, blog.coverImageKey)
            : null,
        };
      });

      return items;
    } catch (error) {
      console.error("Error fetching blogs:", error);
      return [];
    }
  }
);
