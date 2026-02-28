"use server"; // do not remove this line

import { prisma } from "@/lib/prisma";
import { stripHtmlToText } from "@/lib/blog";
import { getPublicUrl } from "@/lib/supabase.public";
import { getCategories } from "@/lib/products";
import { getTranslations } from "next-intl/server";
import { env } from "@/lib/env";
import {
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Stack,
  Typography,
} from "@mui/material";
import Link from "next/link";
import Script from "next/script";
import { notFound } from "next/navigation";
import { constructProductSlug } from "@/lib/formatting/sanitizeUrl";

type BlogDetail = {
  id: string;
  slug: string;
  titleEn: string | null;
  titleFr: string | null;
  titleZh: string | null;
  excerptEn: string | null;
  excerptFr: string | null;
  excerptZh: string | null;
  bodyEnHtml: string | null;
  bodyFrHtml: string | null;
  bodyZhHtml: string | null;
  metaDescriptionEn: string | null;
  metaDescriptionFr: string | null;
  metaDescriptionZh: string | null;
  keywords: string | null;
  coverImageKey: string | null;
  publishedAt: Date | null;
  blogProducts: Array<{
    product: {
      item_number: string;
      item_description: string;
      desc_en: string | null;
      desc_fr: string | null;
      desc_zh: string | null;
    };
  }>;
  blogCategories: Array<{
    categoryEn: string;
  }>;
};

type BlogLocalizedFields = Pick<
  BlogDetail,
  | "titleEn"
  | "titleFr"
  | "titleZh"
  | "excerptEn"
  | "excerptFr"
  | "excerptZh"
  | "bodyEnHtml"
  | "bodyFrHtml"
  | "bodyZhHtml"
  | "metaDescriptionEn"
  | "metaDescriptionFr"
  | "metaDescriptionZh"
>;

function resolveLocalized(locale: string, blog: BlogLocalizedFields) {
  const baseTitle = blog.titleEn ?? "";
  const baseExcerpt = blog.excerptEn ?? null;
  const baseBody = blog.bodyEnHtml ?? "";
  const baseMetaDesc = blog.metaDescriptionEn ?? null;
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
  const metaDescription =
    locale === "fr"
      ? blog.metaDescriptionFr || baseMetaDesc
      : locale === "zh"
        ? blog.metaDescriptionZh || baseMetaDesc
        : baseMetaDesc;
  return { title, excerpt, body, metaDescription };
}

function getProductLabel(locale: string, product: BlogDetail["blogProducts"][0]["product"]) {
  const localized =
    locale === "fr" ? product.desc_fr : locale === "zh" ? product.desc_zh : product.desc_en;
  return localized || product.item_description || product.item_number;
}

function formatDate(value: Date | null) {
  if (!value) return "";
  return value.toISOString().slice(0, 10);
}


export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const p = await params;
  const locale = p.locale;
  const slug = p.slug;
  const now = new Date();

  const blog = await prisma.blog.findFirst({
    where: { slug, status: "PUBLISHED", publishedAt: { lte: now } },
    select: {
      titleEn: true,
      titleFr: true,
      titleZh: true,
      excerptEn: true,
      excerptFr: true,
      excerptZh: true,
      bodyEnHtml: true,
      bodyFrHtml: true,
      bodyZhHtml: true,
      metaDescriptionEn: true,
      metaDescriptionFr: true,
      metaDescriptionZh: true,
      keywords: true,
    },
  });

  if (!blog) {
    return {};
  }

  const localized = resolveLocalized(locale, blog);
  const description =
    localized.metaDescription ||
    localized.excerpt ||
    stripHtmlToText(localized.body).slice(0, 160);
  const baseUrl = process.env.APP_BASE_URL || "http://localhost:3000";
  const canonical = `${baseUrl}/${locale}/blogs/${slug}`;
  const keywords = blog.keywords ? blog.keywords.split(",").map((k) => k.trim()) : undefined;

  return {
    title: `${localized.title} | Blogs`,
    description,
    keywords,
    alternates: {
      canonical,
    },
    openGraph: {
      title: localized.title,
      description,
      url: canonical,
      type: "article",
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const t = await getTranslations("blogs");
  const p = await params;
  const locale = p.locale;
  const slug = p.slug;
  const now = new Date();

  const blog = (await prisma.blog.findFirst({
    where: { slug, status: "PUBLISHED", publishedAt: { lte: now } },
    include: {
      blogProducts: {
        include: {
          product: true,
        },
      },
      blogCategories: true,
    },
  })) as BlogDetail | null;

  if (!blog) {
    notFound();
  }

  const localized = resolveLocalized(locale, blog);
  const categories = await getCategories();
  const categoryMap = new Map(
    categories
      .filter((cat) => cat.category_en)
      .map((cat) => [cat.category_en as string, cat])
  );
  const description =
    localized.metaDescription ||
    localized.excerpt ||
    stripHtmlToText(localized.body).slice(0, 160);
  const baseUrl = process.env.APP_BASE_URL || "http://localhost:3000";
  const canonical = `${baseUrl}/${locale}/blogs/${slug}`;
  const coverUrl = blog.coverImageKey
    ? getPublicUrl(env.STORAGE_BUCKET, blog.coverImageKey)
    : null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: localized.title,
    datePublished: blog.publishedAt ? blog.publishedAt.toISOString() : undefined,
    description,
    mainEntityOfPage: canonical,
    author: {
      "@type": "Organization",
      name: "Kar Wah Trading",
    },
  };

  return (
    <Container maxWidth="md" sx={{ py: 5 }}>
      <Script
        id="blog-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Stack spacing={2}>
        {coverUrl && (
          <Box
            component="img"
            src={coverUrl}
            alt={localized.title}
            sx={{ width: "100%", maxHeight: 360, objectFit: "contain", borderRadius: 2 }}
          />
        )}
        <Typography variant="overline" color="text.secondary">
          {formatDate(blog.publishedAt)}
        </Typography>
        <Typography variant="h4" component="h1" fontWeight={600}>
          {localized.title}
        </Typography>

        {localized.excerpt && (
          <Typography color="text.secondary" variant="subtitle1">
            {localized.excerpt}
          </Typography>
        )}

        <Box
          className="blogProse"
          dangerouslySetInnerHTML={{ __html: localized.body }}
        />

        {(blog.blogCategories.length > 0 || blog.blogProducts.length > 0) && (
          <>
            <Divider sx={{ my: 2 }} />
            <Stack spacing={2}>
              {blog.blogCategories.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>
                    Related categories
                  </Typography>
                  <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                    {blog.blogCategories.map((cat) => {
                      const match = categoryMap.get(cat.categoryEn);
                      const label =
                        locale === "fr"
                          ? match?.category_fr || match?.category_en
                          : locale === "zh"
                            ? match?.category_zh || match?.category_en
                            : match?.category_en;
                      return (
                        <Chip
                          key={cat.categoryEn}
                          label={label || cat.categoryEn}
                          component={Link}
                          href={`/${locale}/catalog?category=${encodeURIComponent(cat.categoryEn)}`}
                          clickable
                        />
                      );
                    })}
                  </Stack>
                </Box>
              )}

              {blog.blogProducts.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>
                    Related products
                  </Typography>
                  <Stack spacing={1}>
                    {blog.blogProducts.map((entry) => (
                      <Button
                        key={entry.product.item_number}
                        component={Link}
                        href={`/${locale}/products/${constructProductSlug(entry.product.item_number, entry.product.item_description)}`}
                        variant="outlined"
                        sx={{ justifyContent: "flex-start" }}
                      >
                        {getProductLabel(locale, entry.product)}
                      </Button>
                    ))}
                  </Stack>
                </Box>
              )}
            </Stack>
          </>
        )}

        <Box
          sx={{
            borderTop: 1,
            borderColor: "divider",
            mt: 4,
            pt: 3,
          }}
        >
          <Typography variant="subtitle2" sx={{ letterSpacing: 0.6 }}>
            {t("about_title")}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            {t("about_body")}
          </Typography>
        </Box>
      </Stack>
    </Container>
  );
}
