const CUSTOMERS_CACHE_TTL_MS = 30_000;

type CacheEntry = {
  expiresAt: number;
  payload: unknown;
};

const customersCache = new Map<string, CacheEntry>();

function buildCacheKey(searchParams: URLSearchParams) {
  const sorted = new URLSearchParams(
    Array.from(searchParams.entries()).sort(([a], [b]) =>
      a.localeCompare(b)
    )
  );
  return sorted.toString();
}

export function getCachedCustomers(searchParams: URLSearchParams) {
  const key = buildCacheKey(searchParams);
  const cached = customersCache.get(key);
  if (!cached) return null;
  if (Date.now() > cached.expiresAt) {
    customersCache.delete(key);
    return null;
  }
  return cached.payload;
}

export function setCachedCustomers(
  searchParams: URLSearchParams,
  payload: unknown
) {
  const key = buildCacheKey(searchParams);
  customersCache.set(key, {
    expiresAt: Date.now() + CUSTOMERS_CACHE_TTL_MS,
    payload,
  });
}

export function clearCustomersCache() {
  customersCache.clear();
}
