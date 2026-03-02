export function getPublicUrl(bucket: string, key: string) {
  // If you use Supabase public buckets, URL format is stable:
  // {SUPABASE_URL}/storage/v1/object/public/{bucket}/{key}
  const baseUrl = process.env.SUPABASE_URL;
  if (!baseUrl) {
    throw new Error("missing SUPABASE_URL");
  }
  return `${baseUrl}/storage/v1/object/public/${bucket}/${key}`;
}
