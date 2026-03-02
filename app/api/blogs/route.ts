import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getPublicUrl } from "@/lib/supabase.public";
import { stripHtmlToText } from "@/lib/blog";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

function resolveLocale(requestLocale?: string) {
  if (!requestLocale) return "en";
  return requestLocale.split(",")[0].split("-")[0];
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const limitParam = Number(searchParams.get("limit") ?? 3);
  const limit = Math.max(1, Math.min(limitParam, 12));

  const headerList = await headers();
  const localeParam =
    searchParams.get("lang") ??
    headerList.get("x-current-locale") ??
    headerList.get("accept-language");
  const locale = resolveLocale(localeParam ?? "en");
  const now = new Date();

  const blogs = await prisma.blog.findMany({
    where: { status: "PUBLISHED", publishedAt: { lte: now } },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: limit,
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

  return NextResponse.json({ items }, { status: 200 });
}
