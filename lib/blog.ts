import sanitizeHtml from "sanitize-html";

const BLOG_ALLOWED_TAGS = ["p", "br", "strong", "em", "ul", "ol", "li", "h2", "h3", "blockquote", "a"];
const BLOG_ALLOWED_ATTRIBUTES = {
  a: ["href", "target", "rel"],
};

export type BlogStatus = "DRAFT" | "AWAITING_PUBLICATION" | "PUBLISHED" | "ARCHIVED";

export function sanitizeBlogHtml(input: string) {
  if (!input) return "";
  return sanitizeHtml(input, {
    allowedTags: BLOG_ALLOWED_TAGS,
    allowedAttributes: BLOG_ALLOWED_ATTRIBUTES,
    allowedSchemes: ["http", "https", "mailto", "tel"],
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href ?? "";
        const isExternal = /^https?:\/\//i.test(href);
        const rel = isExternal ? "noopener noreferrer nofollow" : "noopener noreferrer";
        const target = isExternal ? "_blank" : attribs.target;
        return {
          tagName,
          attribs: {
            ...attribs,
            rel,
            ...(target ? { target } : {}),
          },
        };
      },
    },
  });
}

export function stripHtmlToText(input: string) {
  return input.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export function resolveBlogStatus(
  status: BlogStatus,
  publishedAt: Date | null,
  now: Date = new Date()
): BlogStatus {
  if (status === "ARCHIVED" || status === "DRAFT") return status;
  if (publishedAt && publishedAt > now) return "AWAITING_PUBLICATION";
  return "PUBLISHED";
}

export function slugifyBlog(input: string) {
  const raw = input
    .trim()
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return raw || "";
}
