# Testing Guide

This repository uses `vitest` for unit and lightweight route tests.

## Run tests

```bash
pnpm -s test:unit
```

## Coverage focus added

- Cart business logic: totals, availability, promo revalidation, active cart summary
- Promotions helpers: promo lookup, API formatting behavior
- Admin/API route behavior: admin carts and cart summary guards
- Content and utility logic: blog sanitation/status, i18n override validation, DTO mapping
- Security-sensitive helpers: password policy and admin invite token hashing
- In-memory cache behavior: admin customer cache key stability and TTL expiry

## Test environment notes

- `server-only` imports are shimmed for Vitest via `test/shims/server-only.ts`.
- Shared setup lives in `test/setup.ts`.
