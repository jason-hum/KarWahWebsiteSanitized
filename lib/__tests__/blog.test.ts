import { describe, expect, it } from "vitest";

import {
  resolveBlogStatus,
  sanitizeBlogHtml,
  slugifyBlog,
  stripHtmlToText,
} from "@/lib/blog";

describe("blog helpers", () => {
  it("sanitizes dangerous HTML and hardens external links", () => {
    const html = sanitizeBlogHtml(
      '<p>Hi<script>alert(1)</script></p><a href="https://example.com">Link</a>'
    );

    expect(html).toContain("<p>Hi</p>");
    expect(html).not.toContain("<script>");
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer nofollow"');
  });

  it("keeps internal links without forcing _blank", () => {
    const html = sanitizeBlogHtml('<a href="/catalog">Catalog</a>');

    expect(html).toContain('href="/catalog"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).not.toContain('target="_blank"');
  });

  it("strips HTML into normalized plain text", () => {
    expect(stripHtmlToText("<p>Hello</p>\n<div> world </div>"))
      .toBe("Hello world");
  });

  it("resolves blog status from explicit and scheduled states", () => {
    const now = new Date("2026-02-01T00:00:00.000Z");

    expect(resolveBlogStatus("ARCHIVED", null, now)).toBe("ARCHIVED");
    expect(resolveBlogStatus("DRAFT", null, now)).toBe("DRAFT");
    expect(resolveBlogStatus("PUBLISHED", new Date("2026-03-01T00:00:00.000Z"), now)).toBe(
      "AWAITING_PUBLICATION"
    );
    expect(resolveBlogStatus("PUBLISHED", null, now)).toBe("PUBLISHED");
  });

  it("slugifies titles and removes unsupported punctuation", () => {
    expect(slugifyBlog("  Chef's \"Choice\": New & Popular!  ")).toBe(
      "chefs-choice-new-popular"
    );
    expect(slugifyBlog("***")).toBe("");
  });
});
