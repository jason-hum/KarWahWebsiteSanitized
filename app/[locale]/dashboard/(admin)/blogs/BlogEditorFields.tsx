"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormControlLabel,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { useTranslations } from "next-intl";
import RichTextEditor from "./RichTextEditor";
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

type Props = {
  locale: string;
  blog: BlogFormData;
  categories: CategoryOption[];
  initialCategories: string[];
  initialProducts: ProductOption[];
  archiveLabel: string;
  slugValue: string;
  onSlugChange: (value: string) => void;
  fieldErrors?: Partial<{
    titleEn: string;
    titleFr: string;
    titleZh: string;
    bodyEnHtml: string;
    bodyFrHtml: string;
    bodyZhHtml: string;
  }>;
  onFieldChange?: (fields: {
    titleEn: string;
    titleFr: string;
    titleZh: string;
    bodyEnHtml: string;
    bodyFrHtml: string;
    bodyZhHtml: string;
  }) => void;
  onCoverUploadStateChange?: (uploading: boolean) => void;
};

const LANG_TABS = [
  { key: "en", label: "English" },
  { key: "fr", label: "Français" },
  { key: "zh", label: "中文" },
];

function stripHtmlToText(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function getCategoryLabel(locale: string, category: CategoryOption) {
  if (locale === "fr" && category.category_fr) return category.category_fr;
  if (locale === "zh" && category.category_zh) return category.category_zh;
  return category.category_en ?? "Unnamed category";
}

export default function BlogEditorFields({
  locale,
  blog,
  categories,
  initialCategories,
  initialProducts,
  archiveLabel,
  slugValue,
  onSlugChange,
  fieldErrors,
  onFieldChange,
  onCoverUploadStateChange,
}: Props) {
  const [activeLang, setActiveLang] = useState("en");
  const [bodyEn, setBodyEn] = useState(blog.bodyEnHtml ?? "");
  const [bodyFr, setBodyFr] = useState(blog.bodyFrHtml ?? "");
  const [bodyZh, setBodyZh] = useState(blog.bodyZhHtml ?? "");
  const [titleEn, setTitleEn] = useState(blog.titleEn ?? "");
  const [titleFr, setTitleFr] = useState(blog.titleFr ?? "");
  const [titleZh, setTitleZh] = useState(blog.titleZh ?? "");
  const [excerptEn, setExcerptEn] = useState(blog.excerptEn ?? "");
  const [excerptFr, setExcerptFr] = useState(blog.excerptFr ?? "");
  const [excerptZh, setExcerptZh] = useState(blog.excerptZh ?? "");
  const [metaDescEn, setMetaDescEn] = useState(blog.metaDescriptionEn ?? "");
  const [metaDescFr, setMetaDescFr] = useState(blog.metaDescriptionFr ?? "");
  const [metaDescZh, setMetaDescZh] = useState(blog.metaDescriptionZh ?? "");
  const [keywords, setKeywords] = useState(blog.keywords ?? "");

  // Notify parent component of field changes for publish button state
  useEffect(() => {
    if (onFieldChange) {
      onFieldChange({
        titleEn,
        titleFr,
        titleZh,
        bodyEnHtml: bodyEn,
        bodyFrHtml: bodyFr,
        bodyZhHtml: bodyZh,
      });
    }
  }, [titleEn, titleFr, titleZh, bodyEn, bodyFr, bodyZh, onFieldChange]);
  const [archived, setArchived] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<CategoryOption[]>(
    categories.filter((cat) => cat.category_en && initialCategories.includes(cat.category_en))
  );
  const [selectedProducts, setSelectedProducts] = useState<ProductOption[]>(initialProducts);
  const [productInput, setProductInput] = useState("");
  const [productOptions, setProductOptions] = useState<ProductOption[]>([]);
  const [coverKey, setCoverKey] = useState(blog.coverImageKey ?? "");
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const handleCoverUploadState = onCoverUploadStateChange;

  const t = useTranslations("admin.blogs");

  useEffect(() => {
    setArchived(blog.status === "ARCHIVED");
  }, [blog.status]);

  useEffect(() => {
    if (handleCoverUploadState) {
      handleCoverUploadState(uploadingCover);
    }
  }, [uploadingCover, handleCoverUploadState]);

  useEffect(() => {
    setTitleEn(blog.titleEn ?? "");
    setTitleFr(blog.titleFr ?? "");
    setTitleZh(blog.titleZh ?? "");
    setExcerptEn(blog.excerptEn ?? "");
    setExcerptFr(blog.excerptFr ?? "");
    setExcerptZh(blog.excerptZh ?? "");
    setBodyEn(blog.bodyEnHtml ?? "");
    setBodyFr(blog.bodyFrHtml ?? "");
    setBodyZh(blog.bodyZhHtml ?? "");
  }, [
    blog.titleEn,
    blog.titleFr,
    blog.titleZh,
    blog.excerptEn,
    blog.excerptFr,
    blog.excerptZh,
    blog.bodyEnHtml,
    blog.bodyFrHtml,
    blog.bodyZhHtml,
  ]);

  useEffect(() => {
    if (!productInput.trim()) {
      setProductOptions([]);
      return;
    }

    const handle = window.setTimeout(async () => {
      const res = await fetch(
        `/api/products/all?q=${encodeURIComponent(productInput)}&locale=${locale}&limit=20`
      );
      if (!res.ok) {
        setProductOptions([]);
        return;
      }

      const data = (await res.json()) as { items: Array<Record<string, unknown>> };
      const items = Array.isArray(data.items) ? data.items : [];
      const options = items.map((item) => {
        const record = item as {
          item_number: string;
          item_description?: string | null;
          desc_en?: string | null;
          desc_fr?: string | null;
          desc_zh?: string | null;
        };
        const localized =
          locale === "fr"
            ? record.desc_fr
            : locale === "zh"
              ? record.desc_zh
              : record.desc_en;
        const label = `${record.item_number} — ${localized || record.item_description || record.item_number}`;
        return { item_number: record.item_number, label };
      });
      setProductOptions(options);
    }, 350);

    return () => window.clearTimeout(handle);
  }, [productInput, locale]);

  const mergedProductOptions = useMemo(() => {
    const map = new Map<string, ProductOption>();
    for (const option of [...productOptions, ...selectedProducts]) {
      map.set(option.item_number, option);
    }
    return Array.from(map.values());
  }, [productOptions, selectedProducts]);

  const handleCoverUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingCover(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/blogs/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json().catch(() => ({}))) as {
        key?: string;
        publicUrl?: string;
        message?: string;
      };
      if (!res.ok || !data.key) {
        throw new Error(
          data.message ?? "Upload failed. Please try a JPG/PNG under the size limit."
        );
      }
      setCoverKey(data.key ?? "");
      setCoverUrl(data.publicUrl ?? null);
    } catch (error) {
      console.error("Error uploading cover image:", error);
      setUploadError(
        error instanceof Error
          ? error.message
          : "Upload failed. Please try again with a different image."
      );
    } finally {
      setUploadingCover(false);
    }
  };

  return (
    <Stack spacing={3}>
      <TextField
        name="slug"
        label="Slug* (URL name)"
        value={slugValue}
        onChange={(event) => onSlugChange(event.target.value)}
        required
      />

      <FormControl>
        <FormControlLabel
          control={
            <Switch
              name="archived"
              checked={archived}
              onChange={(event) => setArchived(event.target.checked)}
            />
          }
          label={archiveLabel}
        />
      </FormControl>

      <TextField
        name="publishedAt"
        label="Published at"
        type="datetime-local"
        InputLabelProps={{ shrink: true }}
        defaultValue={blog.publishedAt ?? ""}
        helperText="Leave empty to auto-set on publish."
      />

      <Box>
        <Stack spacing={1}>
          <Typography variant="subtitle2">Cover image</Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }}>
            <Button variant="outlined" component="label" disabled={uploadingCover}>
              {uploadingCover ? "Uploading..." : "Upload image"}
              <input
                hidden
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  handleCoverUpload(file);
                }}
              />
            </Button>
            {uploadingCover && <CircularProgress size={20} />}
            {coverKey && (
              <Typography variant="body2" color="text.secondary">
                Stored as: {coverKey}
              </Typography>
            )}
            {coverKey && (
              <Button size="small" onClick={() => { setCoverKey(""); setCoverUrl(null); }}>
                Clear
              </Button>
            )}
          </Stack>
          {uploadError && (
            <Alert severity="error" sx={{ mt: 1 }}>
              {uploadError}
            </Alert>
          )}
          {coverUrl && (
            <Box
              component="img"
              src={coverUrl}
              alt="Cover preview"
              sx={{ width: "100%", maxWidth: 360, borderRadius: 1, border: 1, borderColor: "divider" }}
            />
          )}
        </Stack>
        <input type="hidden" name="coverImageKey" value={coverKey} />
      </Box>

      <Box>
        <Tabs
          value={activeLang}
          onChange={(_, value) => setActiveLang(value)}
          sx={{ borderBottom: 1, borderColor: "divider" }}
        >
          {LANG_TABS.map((tab) => (
            <Tab key={tab.key} value={tab.key} label={tab.label} />
          ))}
        </Tabs>

        <Box sx={{ pt: 2 }}>
          <Stack spacing={2} sx={{ display: activeLang === "en" ? "flex" : "none" }}>
            <TextField
              name="titleEn"
              label="Title (English)*"
              value={titleEn}
              onChange={(event) => setTitleEn(event.target.value)}
              error={Boolean(fieldErrors?.titleEn && !titleEn.trim())}
              helperText={fieldErrors?.titleEn && !titleEn.trim() ? fieldErrors.titleEn : ""}
            />
            <TextField
              name="excerptEn"
              label="Excerpt (English)"
              value={excerptEn}
              onChange={(event) => setExcerptEn(event.target.value)}
              multiline
              minRows={2}
            />
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Body (English)*
              </Typography>
              <RichTextEditor value={bodyEn} onChange={setBodyEn} />
              {fieldErrors?.bodyEnHtml && !stripHtmlToText(bodyEn) && (
                <Typography color="error" variant="caption" sx={{ mt: 0.5, display: "block" }}>
                  {fieldErrors.bodyEnHtml}
                </Typography>
              )}
            </Box>
          </Stack>

          <Stack spacing={2} sx={{ display: activeLang === "fr" ? "flex" : "none" }}>
            <TextField
              name="titleFr"
              label="Title (French)*"
              value={titleFr}
              onChange={(event) => setTitleFr(event.target.value)}
              error={Boolean(fieldErrors?.titleFr && !titleFr.trim())}
              helperText={fieldErrors?.titleFr && !titleFr.trim() ? fieldErrors.titleFr : ""}
            />
            <TextField
              name="excerptFr"
              label="Excerpt (French)"
              value={excerptFr}
              onChange={(event) => setExcerptFr(event.target.value)}
              multiline
              minRows={2}
            />
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Body (French)*
              </Typography>
              <RichTextEditor value={bodyFr} onChange={setBodyFr} />
              {fieldErrors?.bodyFrHtml && !stripHtmlToText(bodyFr) && (
                <Typography color="error" variant="caption" sx={{ mt: 0.5, display: "block" }}>
                  {fieldErrors.bodyFrHtml}
                </Typography>
              )}
            </Box>
          </Stack>

          <Stack spacing={2} sx={{ display: activeLang === "zh" ? "flex" : "none" }}>
            <TextField
              name="titleZh"
              label="Title (Chinese)*"
              value={titleZh}
              onChange={(event) => setTitleZh(event.target.value)}
              error={Boolean(fieldErrors?.titleZh && !titleZh.trim())}
              helperText={fieldErrors?.titleZh && !titleZh.trim() ? fieldErrors.titleZh : ""}
            />
            <TextField
              name="excerptZh"
              label="Excerpt (Chinese)"
              value={excerptZh}
              onChange={(event) => setExcerptZh(event.target.value)}
              multiline
              minRows={2}
            />
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Body (Chinese)*
              </Typography>
              <RichTextEditor value={bodyZh} onChange={setBodyZh} />
              {fieldErrors?.bodyZhHtml && !stripHtmlToText(bodyZh) && (
                <Typography color="error" variant="caption" sx={{ mt: 0.5, display: "block" }}>
                  {fieldErrors.bodyZhHtml}
                </Typography>
              )}
            </Box>
          </Stack>

          {/* Hidden inputs for body HTML to ensure all language data is submitted */}
          <input type="hidden" name="bodyEnHtml" value={bodyEn} />
          <input type="hidden" name="bodyFrHtml" value={bodyFr} />
          <input type="hidden" name="bodyZhHtml" value={bodyZh} />
        </Box>
      </Box>

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Related products
        </Typography>
        <Autocomplete
          multiple
          options={mergedProductOptions}
          value={selectedProducts}
          onChange={(_, value) => setSelectedProducts(value)}
          onInputChange={(_, value) => setProductInput(value)}
          filterSelectedOptions
          getOptionLabel={(option) => option.label}
          isOptionEqualToValue={(option, value) => option.item_number === value.item_number}
          renderTags={(value: ProductOption[], getTagProps) =>
            value.map((option, index) => (
              <Chip label={option.label} {...getTagProps({ index })} key={option.item_number} />
            ))
          }
          renderInput={(params) => (
            <TextField
              {...params}
              label="Search products"
              placeholder="Type SKU or description"
            />
          )}
        />
        <input
          type="hidden"
          name="productIds"
          value={selectedProducts.map((product) => product.item_number).join(",")}
        />
      </Box>

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Related categories
        </Typography>
        <Autocomplete
          multiple
          options={categories.filter((cat) => cat.category_en)}
          value={selectedCategories}
          onChange={(_, value) => setSelectedCategories(value)}
          filterSelectedOptions
          getOptionLabel={(option) => getCategoryLabel(locale, option)}
          isOptionEqualToValue={(option, value) => option.category_en === value.category_en}
          renderTags={(value: CategoryOption[], getTagProps) =>
            value.map((option, index) => (
              <Chip
                label={getCategoryLabel(locale, option)}
                {...getTagProps({ index })}
                key={option.category_en ?? `${index}`}
              />
            ))
          }
          renderInput={(params) => (
            <TextField
              {...params}
              label="Select categories"
              placeholder="Choose categories"
            />
          )}
        />
        <input
          type="hidden"
          name="categoryEns"
          value={selectedCategories.map((category) => category.category_en).join(",")}
        />
      </Box>

      <Divider sx={{ my: 3 }} />

      <Box>
        <Typography variant="h6" sx={{ mb: 2 }}>
          {t("seo_section")}
        </Typography>
        <Stack spacing={2}>
          <TextField
            name="keywords"
            label={t("keywords_label")}
            value={keywords}
            onChange={(event) => setKeywords(event.target.value)}
            helperText={t("keywords_hint")}
            placeholder="wholesale, restaurant supply, asian ingredients"
          />
          <Tabs
            value={activeLang}
            onChange={(_, value) => setActiveLang(value)}
            sx={{ borderBottom: 1, borderColor: "divider" }}
          >
            {LANG_TABS.map((tab) => (
              <Tab key={tab.key} value={tab.key} label={tab.label} />
            ))}
          </Tabs>
          <Stack spacing={2} sx={{ display: activeLang === "en" ? "flex" : "none" }}>
            <TextField
              name="metaDescriptionEn"
              label={t("meta_description_label", { lang: "English" })}
              value={metaDescEn}
              onChange={(event) => setMetaDescEn(event.target.value)}
              multiline
              minRows={2}
              helperText={`${metaDescEn.length}/160 - ${t("meta_description_hint")}`}
              inputProps={{ maxLength: 160 }}
            />
          </Stack>
          <Stack spacing={2} sx={{ display: activeLang === "fr" ? "flex" : "none" }}>
            <TextField
              name="metaDescriptionFr"
              label={t("meta_description_label", { lang: "Français" })}
              value={metaDescFr}
              onChange={(event) => setMetaDescFr(event.target.value)}
              multiline
              minRows={2}
              helperText={`${metaDescFr.length}/160 - ${t("meta_description_hint")}`}
              inputProps={{ maxLength: 160 }}
            />
          </Stack>
          <Stack spacing={2} sx={{ display: activeLang === "zh" ? "flex" : "none" }}>
            <TextField
              name="metaDescriptionZh"
              label={t("meta_description_label", { lang: "中文" })}
              value={metaDescZh}
              onChange={(event) => setMetaDescZh(event.target.value)}
              multiline
              minRows={2}
              helperText={`${metaDescZh.length}/160 - ${t("meta_description_hint")}`}
              inputProps={{ maxLength: 160 }}
            />
          </Stack>
        </Stack>
      </Box>
    </Stack>
  );
}
