"use server"; // do not remove this line

import { prisma } from "@/lib/prisma";
import { stripHtmlToText } from "@/lib/blog";
import { getPublicUrl } from "@/lib/supabase.public";
import { env } from "@/lib/env";
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Container,
  Grid,
  Stack,
  Typography,
} from "@mui/material";
import { getTranslations } from "next-intl/server";
import Link from "next/link";

type BlogListItem = {
  id: string;
  slug: string;
  publishedAt: Date | null;
  coverImageKey: string | null;
  titleEn: string | null;
  titleFr: string | null;
  titleZh: string | null;
  excerptEn: string | null;
  excerptFr: string | null;
  excerptZh: string | null;
  bodyEnHtml: string | null;
  bodyFrHtml: string | null;
  bodyZhHtml: string | null;
};

function resolveLocalized(locale: string, blog: BlogListItem) {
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
  return { title, excerpt, body };
}

function formatDate(value: Date | null) {
  if (!value) return "";
  return value.toISOString().slice(0, 10);
}


export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const p = await params;
  const locale = p.locale;
  const baseUrl = process.env.APP_BASE_URL || "http://localhost:3000";
  const canonical = `${baseUrl}/${locale}/blogs`;
  return {
    title: "Blogs",
    description: "Guides, sourcing notes, and operational tips.",
    alternates: {
      canonical,
    },
  };
}

export default async function BlogsPage({ params }: { params: Promise<{ locale: string }> }) {
  const t = await getTranslations("blogs");
  const p = await params;
  const locale = p.locale;
  const now = new Date();

  const blogs = (await prisma.blog.findMany({
    where: {
      status: "PUBLISHED",
      publishedAt: { lte: now },
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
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
  })) as BlogListItem[];

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      <Stack spacing={1} sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" fontWeight={700}>
          {t("title")}
        </Typography>
        <Typography color="text.secondary">{t("subtitle")}</Typography>
      </Stack>

      <Grid container spacing={3}>
        {blogs.map((blog) => {
          const localized = resolveLocalized(locale, blog);
          const excerptText =
            localized.excerpt || stripHtmlToText(localized.body).slice(0, 180);
          const coverUrl = blog.coverImageKey
            ? getPublicUrl(env.STORAGE_BUCKET, blog.coverImageKey)
            : null;

          return (
            <Grid key={blog.id} size={{ xs: 12, md: 6 }}>
              <Card variant="outlined" sx={{ height: "100%" }}>
                <CardActionArea
                  component={Link}
                  href={`/${locale}/blogs/${blog.slug}`}
                  sx={{ height: "100%", alignItems: "stretch" }}
                >
                  <CardContent>
                    <Stack spacing={1}>
                      {coverUrl && (
                        <Box
                          component="img"
                          src={coverUrl}
                          alt={localized.title}
                          sx={{ width: "100%", height: 180, objectFit: "contain", borderRadius: 1 }}
                        />
                      )}
                      <Typography variant="overline" color="text.secondary">
                        {formatDate(blog.publishedAt)}
                      </Typography>
                      <Typography variant="h6" sx={{ color: "text.primary" }}>
                        {localized.title}
                      </Typography>
                      <Typography color="text.secondary">{excerptText}</Typography>
                    </Stack>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {blogs.length === 0 && (
        <Box sx={{ mt: 4 }}>
          <Typography color="text.secondary">{t("empty")}</Typography>
        </Box>
      )}
    </Container>
  );
}
