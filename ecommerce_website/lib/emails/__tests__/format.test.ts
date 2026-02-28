import { describe, expect, it } from "vitest";

import {
  formatSenderAddress,
  renderHtmlFooter,
  withStandardFooter,
} from "@/lib/emails/format";

describe("email format helpers", () => {
  it("appends standard footer lines", () => {
    const lines = withStandardFooter(["Line 1", "Line 2"]);

    expect(lines.slice(0, 2)).toEqual(["Line 1", "Line 2"]);
    expect(lines).toContain("Best regards,");
    expect(lines).toContain("Example Trading Co.");
    expect(lines).toContain("support@example.com");
  });

  it("renders html footer with support mailto link", () => {
    const html = renderHtmlFooter();

    expect(html).toContain("Example Trading Co.");
    expect(html).toContain("mailto:support@example.com");
  });

  it("formats sender display names by type", () => {
    expect(formatSenderAddress("support@example.com", "support")).toBe(
      "Example Support <support@example.com>"
    );
    expect(formatSenderAddress("noreply@example.com", "noreply")).toBe(
      "Example No-Reply <noreply@example.com>"
    );
  });
});
