# System Architecture

This document outlines the architecture of the E-Commerce Website, with a focus on caching and data flow.

## Product Caching

### Overview

We employ an optimized global server-side caching strategy for our ~600 products using Next.js `unstable_cache`. This dramatically improves performance by:
- Reducing database queries from every request to once per minute.
- Pre-caching sorted indices for instant locale-aware sorting.
- Minimal memory overhead (~5-10MB total for all data + indices).
- Providing near-instant autocomplete and search responses.

### High-Level Design

Our caching mechanism is a two-tier system:

1.  **Base Product Cache**: This holds the core product data.
2.  **Sorted Indices**: These are lightweight pointers to the base data, pre-sorted for various locales and sorting preferences.

```
┌─────────────────────────────────────────────────────────────────┐
│                     Next.js unstable_cache                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │ BASE PRODUCT CACHE (2 entries, ~5MB each)                │ │
│  ├───────────────────────────────────────────────────────────┤ │
│  │ Key: all-products-inStock                                 │ │
│  │ Value: {                                                  │ │
│  │   products: ProductWithImages[],     // 300-400 items    │ │
│  │   productMap: Map<item_number, Product>  // O(1) lookup  │ │
│  │ }                                                         │ │
│  ├───────────────────────────────────────────────────────────┤ │
│  │ Key: all-products-includeOutOfStock                       │ │
│  │ Value: {                                                  │ │
│  │   products: ProductWithImages[],     // ~600 items       │ │
│  │   productMap: Map<item_number, Product>  // O(1) lookup  │ │
│  │ }                                                         │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │ SORTED INDICES (18 entries, ~5KB each)                   │ │
│  ├───────────────────────────────────────────────────────────┤ │
│  │ Key: sorted-index-inStock-en-default                      │ │
│  │ Value: ["item_123", "item_045", "item_789", ...]         │ │
│  ├───────────────────────────────────────────────────────────┤ │
│  │ ... (17 more for other locales, sorts, and stock options) │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│  TTL: 60 seconds (configurable)                               │
│  Tag: "products" (for instant invalidation)                   │
└─────────────────────────────────────────────────────────────────┘
```

### Request Flow

Here is an example of a user request and how the cache is utilized:

**Scenario**: A French user is viewing the second page of the product catalog, sorted alphabetically.

1.  **Request**: `/catalog?locale=fr&sort=az&page=2`
2.  **Server Call**: `getProductListWithMeta({ locale: "fr", sort: "az", page: 2, ... })`
3.  **Cache Lookups**:
    *   `getCachedProducts(false)` is called to get the base product data.
    *   `getCachedSortedIndex(false, "fr", "az")` is called to get the pre-sorted list of product IDs for the French locale.
4.  **Reconstruction**: The sorted list of products is reconstructed by looking up each product ID from the sorted index in the `productMap`.
5.  **Filtering & Pagination**: Any search filters, category selections, or brand filters are applied. The final list is then paginated.
6.  **Response**: The server returns the 20 products for the requested page, pre-sorted and ready to be displayed.

This entire process takes approximately 2-3ms, as it's all served from the cache.

### Cache Invalidation

The cache is invalidated automatically whenever a product is created, updated, or deleted. This is achieved by using the `revalidateTag("products")` function from Next.js, which marks all cache entries with the "products" tag as stale.

The next request that comes in will result in a cache miss, and the cache will be rebuilt with the fresh data from the database.

### Performance

| Operation          | Without Cache | With Cache   | Improvement      |
| ------------------ | ------------- | ------------ | ---------------- |
| Subsequent Request | 50-200ms      | 2-3ms        | **20-100x faster** |
| Autocomplete       | 50-200ms      | ~2-3ms       | **Near-instant** |
| Pagination         | 50-200ms      | ~2-3ms       | **20-100x faster** |
| Locale/Sort Change | 50-200ms      | ~2-3ms       | **20-100x faster** |

### Memory Usage

-   **Optimized Approach**: ~7.6MB
-   **Naive Approach (18 full copies)**: ~90MB
-   **Memory Savings**: **91%**

### Future Enhancements

-   **Separate inventory cache**: Cache inventory quantities with a shorter TTL for stock-critical operations.
-   **Preload cache on server start**: Warm the cache during server initialization to eliminate the first-request cache miss.
-   **External cache (Redis)**: For scaling to multiple servers, a shared cache can be used.
-   **Incremental cache updates**: Instead of invalidating the entire cache, only update the affected entries.

For more details on the implementation, see `lib/products/cache.ts`.
