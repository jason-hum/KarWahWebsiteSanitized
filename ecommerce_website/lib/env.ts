// lib/env.ts
// Centralized environment variable configuration
import "server-only";

const env = {
  STORAGE_BUCKET: process.env.STORAGE_BUCKET || "karwah-assets",
  INVOICE_STORAGE_BUCKET: process.env.INVOICE_STORAGE_BUCKET || process.env.STORAGE_BUCKET || "karwah-assets",
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  // Add other environment variables as needed
} as const;

// Validation
if (!env.SUPABASE_URL) {
  throw new Error("Missing env.SUPABASE_URL");
}
if (!env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Missing env.SUPABASE_SERVICE_ROLE_KEY");
}

export { env };
