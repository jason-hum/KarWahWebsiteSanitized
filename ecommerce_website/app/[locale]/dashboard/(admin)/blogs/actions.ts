"use server";

import crypto from "node:crypto";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import {
  resolveBlogStatus,
  sanitizeBlogHtml,
  slugifyBlog,
  stripHtmlToText,
} from "@/lib/blog";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";

function parseDate(value: FormDataEntryValue | null) {
  if (!value) return null;
  const s = String(value);
  return s ? new Date(s) : null;
}

function getLocale(formData: FormData) {
  return (formData.get("locale") ?? "en").toString();
}

function parseList(formData: FormData, key: string) {
  const raw = (formData.get(key) ?? "").toString();
  return raw
    .split(/[\n,]/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

const BLOG_COVER_PREFIX = "blogs/";

function normalizeCoverImageKey(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      const prefix = `/storage/v1/object/public/${env.STORAGE_BUCKET}/`;
      if (!url.pathname.startsWith(prefix)) {
        return null;
      }
      const key = decodeURIComponent(url.pathname.slice(prefix.length));
      return key.startsWith(BLOG_COVER_PREFIX) ? key : null;
    } catch {
      return null;
    }
  }

  return trimmed.startsWith(BLOG_COVER_PREFIX) ? trimmed : null;
}

function resolveSlug(input: string | null, fallback: string) {
  if (input) {
    const base = slugifyBlog(input);
    if (base) return base;
  }
  return `blog-${fallback}`;
}

function revalidateBlogPaths(locale: string, slug?: string | null) {
  revalidatePath(`/${locale}/dashboard/blogs`);
  revalidatePath(`/${locale}/blogs`);
  if (slug) {
    revalidatePath(`/${locale}/blogs/${slug}`);
  }
}

export async function createBlog(formData: FormData) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    throw new Error("unauthorized");
  }

  const locale = getLocale(formData);
  const titleEn = null;
  const titleFr = null;
  const titleZh = null;
  const slugSuffix = crypto.randomUUID().slice(0, 8);
  const slug = `${resolveSlug(titleEn, slugSuffix)}-${slugSuffix}`;

    const blog = await prisma.blog.create({
      data: {
        slug,
        titleEn,
        titleFr,
        titleZh,
        bodyEnHtml: "<p></p>",
        bodyFrHtml: "<p></p>",
        bodyZhHtml: "<p></p>",
        status: "DRAFT",
      },
    });

  revalidateBlogPaths(locale, slug);
  redirect(`/${locale}/dashboard/blogs/${blog.id}`);
}

type BlogFieldErrors = Partial<{
  titleEn: string;
  titleFr: string;
  titleZh: string;
  bodyEnHtml: string;
  bodyFrHtml: string;
  bodyZhHtml: string;
}>;

type BlogFormState = {
  formError?: string;
  fieldErrors?: BlogFieldErrors;
  successMessage?: string;
  action?: "save" | "publish";
};

export async function updateBlog(
  _prevState: BlogFormState,
  formData: FormData
): Promise<BlogFormState> {
  try {
    const auth = await getAuth();
    if (!auth || auth.role !== "ADMIN") {
      return { formError: "Unauthorized." };
    }

    const locale = getLocale(formData);
    const id = String(formData.get("id") ?? "");
    const titleEn = String(formData.get("titleEn") ?? "").trim();
    const titleFr = String(formData.get("titleFr") ?? "").trim();
    const titleZh = String(formData.get("titleZh") ?? "").trim();
    const excerptEn = String(formData.get("excerptEn") ?? "").trim() || null;
    const excerptFr = String(formData.get("excerptFr") ?? "").trim() || null;
    const excerptZh = String(formData.get("excerptZh") ?? "").trim() || null;
    const metaDescriptionEn = String(formData.get("metaDescriptionEn") ?? "").trim() || null;
    const metaDescriptionFr = String(formData.get("metaDescriptionFr") ?? "").trim() || null;
    const metaDescriptionZh = String(formData.get("metaDescriptionZh") ?? "").trim() || null;
    const keywords = String(formData.get("keywords") ?? "").trim() || null;
    const rawCoverImageKey = String(formData.get("coverImageKey") ?? "").trim();
    const coverImageKey = normalizeCoverImageKey(rawCoverImageKey);
    const isArchived = formData.get("archived") === "on";
    const intent = String(formData.get("intent") ?? "save");
    const slugInput = String(formData.get("slug") ?? "").trim();
    const slug = slugInput || resolveSlug(titleEn, id.slice(0, 6));

    const bodyEnHtml = sanitizeBlogHtml(String(formData.get("bodyEnHtml") ?? ""));
    const bodyFrHtml = sanitizeBlogHtml(String(formData.get("bodyFrHtml") ?? ""));
    const bodyZhHtml = sanitizeBlogHtml(String(formData.get("bodyZhHtml") ?? ""));

    const publishedAtInput = parseDate(formData.get("publishedAt"));
    const publishedAt = publishedAtInput ?? new Date();

    const productIds = parseList(formData, "productIds");
    const categoryEns = parseList(formData, "categoryEns");

    const fieldErrors: BlogFieldErrors = {};
    const shouldPublish = intent === "publish";
    if (shouldPublish && isArchived) {
      return { formError: "Archived blogs cannot be published.", action: "publish" };
    }
    if (shouldPublish) {
      if (!titleEn) fieldErrors.titleEn = "Title (English) is required.";
      if (!titleFr) fieldErrors.titleFr = "Title (French) is required.";
      if (!titleZh) fieldErrors.titleZh = "Title (Chinese) is required.";
      if (!stripHtmlToText(bodyEnHtml)) fieldErrors.bodyEnHtml = "Body (English) is required.";
      if (!stripHtmlToText(bodyFrHtml)) fieldErrors.bodyFrHtml = "Body (French) is required.";
      if (!stripHtmlToText(bodyZhHtml)) fieldErrors.bodyZhHtml = "Body (Chinese) is required.";
    }
    if (Object.keys(fieldErrors).length) {
      return { fieldErrors, action: shouldPublish ? "publish" : "save" };
    }
    if (rawCoverImageKey && !coverImageKey) {
      return {
        formError: "Cover image must be uploaded to the CDN.",
        action: shouldPublish ? "publish" : "save",
      };
    }

    const status = isArchived
      ? "ARCHIVED"
      : shouldPublish
        ? resolveBlogStatus("PUBLISHED", publishedAt)
        : "DRAFT";

    await prisma.$transaction([
      prisma.blog.update({
        where: { id },
        data: {
          slug,
          status,
          titleEn: titleEn || null,
          titleFr: titleFr || null,
          titleZh: titleZh || null,
          excerptEn,
          excerptFr,
          excerptZh,
          bodyEnHtml: stripHtmlToText(bodyEnHtml) ? bodyEnHtml : null,
          bodyFrHtml: stripHtmlToText(bodyFrHtml) ? bodyFrHtml : null,
          bodyZhHtml: stripHtmlToText(bodyZhHtml) ? bodyZhHtml : null,
          metaDescriptionEn,
          metaDescriptionFr,
          metaDescriptionZh,
          keywords,
          coverImageKey,
          publishedAt: shouldPublish ? publishedAt : publishedAtInput,
        },
      }),
      prisma.blogProduct.deleteMany({ where: { blogId: id } }),
      prisma.blogProduct.createMany({
        data: productIds.map((productId) => ({ blogId: id, productId })),
        skipDuplicates: true,
      }),
      prisma.blogCategory.deleteMany({ where: { blogId: id } }),
      prisma.blogCategory.createMany({
        data: categoryEns.map((categoryEn) => ({ blogId: id, categoryEn })),
        skipDuplicates: true,
      }),
    ]);

    revalidateBlogPaths(locale, slug);
    const successMessage = shouldPublish
      ? status === "AWAITING_PUBLICATION"
        ? "Blog scheduled."
        : "Blog published."
      : "Draft saved.";
    return {
      successMessage,
      action: shouldPublish ? "publish" : "save",
    };
  } catch (error) {
    console.error("Blog save failed:", error);
    return { formError: "Save failed. Please try again." };
  }
}

export async function deleteBlog(formData: FormData) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    throw new Error("unauthorized");
  }

  const locale = getLocale(formData);
  const id = String(formData.get("id") ?? "");
  const confirm = String(formData.get("confirm") ?? "").trim();
  if (!confirm) {
    throw new Error("confirmation required");
  }

  const blog = await prisma.blog.delete({ where: { id } });
  revalidateBlogPaths(locale, blog?.slug);
  redirect(`/${locale}/dashboard/blogs`);
}
