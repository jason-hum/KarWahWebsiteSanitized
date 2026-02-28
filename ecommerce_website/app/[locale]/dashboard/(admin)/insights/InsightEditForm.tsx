"use client";

import React from "react";
import { Alert, Button, Stack, Tooltip } from "@mui/material";
import BlogEditorFields from "./InsightEditorFields";
import { updateBlog } from "./actions";
import { useTranslations } from "next-intl";
import type { BlogStatus } from "@/lib/blog";

type BlogFormData = {
  slug: string;
  status: BlogStatus;
  titleEn: string;
  titleFr: string;
  titleZh: string;
  excerptEn: string | null;
  excerptFr: string | null;
  excerptZh: string | null;
  bodyEnHtml: string;
  bodyFrHtml: string;
  bodyZhHtml: string;
  metaDescriptionEn: string | null;
  metaDescriptionFr: string | null;
  metaDescriptionZh: string | null;
  keywords: string | null;
  coverImageKey: string | null;
  publishedAt: string | null;
};

type CategoryOption = {
  category_en: string | null;
  category_fr: string | null;
  category_zh: string | null;
  category_num: string | null;
};

type ProductOption = {
  item_number: string;
  label: string;
};

function stripHtmlToText(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export default function BlogEditForm({
  locale,
  id,
  blog,
  categories,
  initialCategories,
  initialProducts,
  saveLabel,
  publishLabel,
  archiveLabel,
  viewLabel,
}: {
  locale: string;
  id: string;
  blog: BlogFormData;
  categories: CategoryOption[];
  initialCategories: string[];
  initialProducts: ProductOption[];
  saveLabel: string;
  publishLabel: string;
  archiveLabel: string;
  viewLabel: string;
}) {
  const t = useTranslations("admin.blogs");
  const [state, formAction] = React.useActionState(updateBlog, {});
  const intentRef = React.useRef<HTMLInputElement>(null);
  const [slug, setSlug] = React.useState(blog.slug);
  const [fieldValues, setFieldValues] = React.useState({
    titleEn: blog.titleEn,
    titleFr: blog.titleFr,
    titleZh: blog.titleZh,
    bodyEnHtml: blog.bodyEnHtml,
    bodyFrHtml: blog.bodyFrHtml,
    bodyZhHtml: blog.bodyZhHtml,
  });
  const [coverUploading, setCoverUploading] = React.useState(false);

  // Check if all required fields are filled for publishing
  const canPublish = Boolean(
    fieldValues.titleEn?.trim() &&
      fieldValues.titleFr?.trim() &&
      fieldValues.titleZh?.trim() &&
      stripHtmlToText(fieldValues.bodyEnHtml || "") &&
      stripHtmlToText(fieldValues.bodyFrHtml || "") &&
      stripHtmlToText(fieldValues.bodyZhHtml || "")
  );

  const isPublished = blog.status === "PUBLISHED";
  const viewHrefResolved = `/${locale}/blogs/${encodeURIComponent(
    slug.trim() || blog.slug
  )}`;

  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="locale" value={locale} />
      <input ref={intentRef} type="hidden" name="intent" defaultValue="save" />
      <Stack spacing={2}>
        {state?.formError && <Alert severity="error">{state.formError}</Alert>}
        {state?.successMessage && <Alert severity="success">{state.successMessage}</Alert>}
        <BlogEditorFields
          locale={locale}
          blog={blog}
          categories={categories}
          initialCategories={initialCategories}
          initialProducts={initialProducts}
          fieldErrors={state?.fieldErrors}
          archiveLabel={archiveLabel}
          slugValue={slug}
          onSlugChange={setSlug}
          onFieldChange={setFieldValues}
          onCoverUploadStateChange={setCoverUploading}
        />
        <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
          <Button
            variant="contained"
            type="submit"
            onClick={() => {
              if (intentRef.current) intentRef.current.value = "save";
            }}
            disabled={coverUploading}
          >
            {saveLabel}
          </Button>
          <Tooltip
            title={
              !canPublish
                ? t("required_fields_notice")
                : coverUploading
                  ? "Cover image is uploading."
                  : ""
            }
            arrow
            disableHoverListener={canPublish && !coverUploading}
          >
            <span>
              <Button
                variant="outlined"
                type="submit"
                onClick={() => {
                  if (intentRef.current) intentRef.current.value = "publish";
                }}
                disabled={!canPublish || coverUploading}
              >
                {publishLabel}
              </Button>
            </span>
          </Tooltip>
          <Tooltip
            title={!isPublished ? "Blog must be published first" : ""}
            arrow
            disableHoverListener={isPublished}
          >
            <span>
              <Button variant="outlined" href={viewHrefResolved} disabled={!isPublished}>
                {viewLabel}
              </Button>
            </span>
          </Tooltip>
        </Stack>
      </Stack>
    </form>
  );
}
