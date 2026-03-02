import { getAuth } from "@/lib/auth/auth";
import { resolveBlogStatus, type BlogStatus } from "@/lib/blog";
import { prisma } from "@/lib/prisma";
import { createBlog } from "./actions";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Typography,
} from "@mui/material";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import Link from "next/link";

type BlogRow = {
  id: string;
  slug: string;
  status: BlogStatus;
  titleEn: string;
  titleFr: string | null;
  titleZh: string | null;
  updatedAt: Date;
  publishedAt: Date | null;
};

function resolveTitle(locale: string, blog: BlogRow) {
  if (locale === "fr" && blog.titleFr) return blog.titleFr;
  if (locale === "zh" && blog.titleZh) return blog.titleZh;
  return blog.titleEn || "Untitled blog";
}

function formatDate(value: Date | null) {
  if (!value) return "—";
  return value.toISOString().slice(0, 10);
}

export default async function BlogsPage({ params }: { params: Promise<{ locale: string }> }) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    redirect("/");
  }

  const t = await getTranslations("admin.blogs");
  const p = await params;
  const locale = p.locale;
  const now = new Date();

  const blogs = (await prisma.blog.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      slug: true,
      status: true,
      titleEn: true,
      titleFr: true,
      titleZh: true,
      updatedAt: true,
      publishedAt: true,
    },
  })) as BlogRow[];

  return (
    <Box sx={{ p: { xs: 1, md: 0 } }}>
      <Stack spacing={1} sx={{ mb: 2 }}>
        <Typography variant="h5" fontWeight={600}>
          {t("title")}
        </Typography>
        <Typography color="text.secondary">{t("subtitle")}</Typography>
      </Stack>

      <Card variant="outlined">
        <CardContent>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
            <Typography variant="subtitle1" fontWeight={600}>
              {t("list_title")}
            </Typography>
            <form action={createBlog}>
              <input type="hidden" name="locale" value={locale} />
              <Button variant="contained" type="submit">
                {t("create")}
              </Button>
            </form>
          </Stack>
          <Divider sx={{ mb: 2 }} />

          <Stack spacing={2}>
            {blogs.map((blog) => {
              const displayStatus = resolveBlogStatus(blog.status, blog.publishedAt, now);
              return (
                <Box
                  key={blog.id}
                  sx={{ border: 1, borderColor: "divider", borderRadius: 1, p: 2 }}
                >
                  <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }}>
                    <Box sx={{ flex: 1 }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                        <Typography fontWeight={600}>{resolveTitle(locale, blog)}</Typography>
                        <Chip
                          label={t(`status.${displayStatus.toLowerCase()}` as const)}
                          size="small"
                          color={
                            displayStatus === "PUBLISHED"
                              ? "success"
                              : displayStatus === "AWAITING_PUBLICATION"
                                ? "warning"
                                : "default"
                          }
                        />
                      </Stack>
                      <Typography variant="caption" color="text.secondary">
                        {t("slug")}: {blog.slug}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        {t("updated")}: {formatDate(blog.updatedAt)} · {t("published")}:{" "}
                        {formatDate(blog.publishedAt)}
                      </Typography>
                    </Box>
                    <Button
                      component={Link}
                      href={`/${locale}/dashboard/blogs/${blog.id}`}
                      variant="outlined"
                    >
                      {t("edit")}
                    </Button>
                  </Stack>
                </Box>
              );
            })}
            {blogs.length === 0 && (
              <Typography color="text.secondary" variant="body2">
                {t("empty")}
              </Typography>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
