/**
 * Sanitizes a product description for use in URLs.
 * Converts to lowercase, removes special characters, and replaces spaces/underscores with hyphens.
 * Example: "Beans / mung (Peeled) _ Split 55 lb @ !" -> "beans-mung-peeled-split-55-lb"
 */
export function sanitizeDescriptionForUrl(description: string): string {
  return description
    .toLowerCase() // convert to lowercase
    .replace(/[^a-z0-9\s\-_]/g, "") // remove special characters except spaces, hyphens, underscores
    .replace(/[\s_]+/g, "-") // replace spaces and underscores with hyphens
    .replace(/-+/g, "-") // collapse multiple hyphens into single
    .replace(/^-|-$/g, ""); // remove leading/trailing hyphens
}

/**
 * Constructs a SEO-friendly product URL slug with item_number and sanitized description.
 * Example: "12345/beans-mung-peeled-split-55-lb"
 * The item_number is used for lookups; description is for SEO only.
 */
export function constructProductSlug(
  itemNumber: string,
  description: string
): string {
  const sanitized = sanitizeDescriptionForUrl(description);
  return sanitized ? `${itemNumber}/${sanitized}` : itemNumber;
}

/**
 * Extracts the item_number from a product slug.
 * Works with both formats:
 * - "12345" -> "12345"
 * - "12345/beans-mung-peeled-split-55-lb" -> "12345"
 */
export function extractItemNumberFromSlug(slug: string): string {
  return slug.split("/")[0];
}
