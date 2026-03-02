import {
  sanitizeDescriptionForUrl,
  constructProductSlug,
  extractItemNumberFromSlug,
} from "../sanitizeUrl";

describe("sanitizeDescriptionForUrl", () => {
  it("converts to lowercase and removes special characters", () => {
    const result = sanitizeDescriptionForUrl("Beans / mung (Peeled) _ Split 55 lb @ !");
    expect(result).toBe("beans-mung-peeled-split-55-lb");
  });

  it("handles empty strings", () => {
    const result = sanitizeDescriptionForUrl("");
    expect(result).toBe("");
  });

  it("handles strings with only special characters", () => {
    const result = sanitizeDescriptionForUrl("!@#$%^&*()");
    expect(result).toBe("");
  });

  it("replaces multiple spaces with single hyphen", () => {
    const result = sanitizeDescriptionForUrl("hello   world");
    expect(result).toBe("hello-world");
  });

  it("removes leading and trailing hyphens", () => {
    const result = sanitizeDescriptionForUrl("---hello world---");
    expect(result).toBe("hello-world");
  });

  it("preserves numbers", () => {
    const result = sanitizeDescriptionForUrl("Product 123 ABC");
    expect(result).toBe("product-123-abc");
  });
});

describe("constructProductSlug", () => {
  it("creates slug with item_number and description", () => {
    const result = constructProductSlug("12345", "Beans / mung (Peeled) _ Split 55 lb @ !");
    expect(result).toBe("12345/beans-mung-peeled-split-55-lb");
  });

  it("returns only item_number if description is empty", () => {
    const result = constructProductSlug("12345", "");
    expect(result).toBe("12345");
  });

  it("returns only item_number if description sanitizes to empty", () => {
    const result = constructProductSlug("12345", "!@#$%");
    expect(result).toBe("12345");
  });
});

describe("extractItemNumberFromSlug", () => {
  it("extracts item_number from full slug", () => {
    const result = extractItemNumberFromSlug("12345/beans-mung-peeled-split-55-lb");
    expect(result).toBe("12345");
  });

  it("extracts item_number from slug without description", () => {
    const result = extractItemNumberFromSlug("12345");
    expect(result).toBe("12345");
  });

  it("handles edge case with multiple slashes", () => {
    const result = extractItemNumberFromSlug("12345/part1/part2");
    expect(result).toBe("12345");
  });
});
