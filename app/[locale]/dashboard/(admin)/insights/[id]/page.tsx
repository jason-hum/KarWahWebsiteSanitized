import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { getCategories } from "@/lib/products";
import { deleteBlog } from "../actions";
import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import BlogEditForm from "../InsightEditForm";

function toDateInput(value?: Date | string | null) {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16);
}

function getProductLabel(locale: string, product: {
  item_number: string;
  item_description: string;
  desc_en: string | null;
  desc_fr: string | null;
  desc_zh: string | null;
}) {
  const localized =
    locale === "fr" ? product.desc_fr : locale === "zh" ? product.desc_zh : product.desc_en;
  return `${product.item_number} — ${localized || product.item_description || product.item_number}`;
}

export default async function BlogEditPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    redirect("/");
  }

  const t = await getTranslations("admin.blogs");
  const p = await params;
  const locale = p.locale;
  const id = p.id;

  const blog = await prisma.blog.findUnique({
    where: { id },
    include: {
      blogProducts: {
        include: {
          product: true,
        },
      },
      blogCategories: true,
    },
  });

  if (!blog) {
    notFound();
  }

  const categories = await getCategories();

  const initialProducts = blog.blogProducts.map((entry) => ({
    item_number: entry.product.item_number,
    label: getProductLabel(locale, entry.product),
  }));

  const initialCategories = blog.blogCategories.map((entry) => entry.categoryEn);

  return (
    <Box sx={{ p: { xs: 1, md: 0 } }}>
      <Stack spacing={1} sx={{ mb: 2 }}>
        <Typography variant="h5" fontWeight={600}>
          {t("edit_title")}
        </Typography>
            <Typography color="text.secondary">{t("edit_subtitle")}</Typography>
          </Stack>

          <Card variant="outlined">
            <CardContent>
              <BlogEditForm
                locale={locale}
                id={blog.id}
                blog={{
                  slug: blog.slug,
                  status: blog.status,
                  titleEn: blog.titleEn ?? "",
                  titleFr: blog.titleFr ?? "",
                  titleZh: blog.titleZh ?? "",
                  excerptEn: blog.excerptEn,
                  excerptFr: blog.excerptFr,
                  excerptZh: blog.excerptZh,
                  bodyEnHtml: blog.bodyEnHtml ?? "",
                  bodyFrHtml: blog.bodyFrHtml ?? "",
                  bodyZhHtml: blog.bodyZhHtml ?? "",
                  metaDescriptionEn: blog.metaDescriptionEn,
                  metaDescriptionFr: blog.metaDescriptionFr,
                  metaDescriptionZh: blog.metaDescriptionZh,
                  keywords: blog.keywords,
                  coverImageKey: blog.coverImageKey,
                  publishedAt: toDateInput(blog.publishedAt),
                }}
                categories={categories}
                initialCategories={initialCategories}
                initialProducts={initialProducts}
                saveLabel={t("save_draft")}
                publishLabel={t("publish")}
                archiveLabel={t("archive_toggle")}
                viewLabel={t("view_public")}
              />

          <Divider sx={{ my: 3 }} />

          <Stack spacing={2}>
            <Typography variant="subtitle2" color="text.secondary">
              {t("delete_title")}
            </Typography>
            <form action={deleteBlog}>
              <input type="hidden" name="id" value={blog.id} />
              <input type="hidden" name="locale" value={locale} />
              <TextField
                name="confirm"
                label={t("delete_confirm_label")}
                placeholder={blog.slug}
                helperText={t("delete_confirm_hint", { slug: blog.slug })}
              />
              <Button variant="outlined" color="error" type="submit" sx={{ mt: 2 }}>
                {t("delete")}
              </Button>
            </form>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
