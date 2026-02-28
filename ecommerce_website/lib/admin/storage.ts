import { env } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase.admin.server";

const encodeStoragePath = (value: string): string =>
  value
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

const uploadViaRest = async (
  storageKey: string,
  buffer: Buffer,
  mimeType: string
): Promise<void> => {
  const baseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!baseUrl || !serviceKey) {
    throw new Error("Missing Supabase storage credentials");
  }

  const url = `${baseUrl}/storage/v1/object/${env.STORAGE_BUCKET}/${encodeStoragePath(storageKey)}`;
  const body = new Uint8Array(buffer);
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      "Content-Type": mimeType,
      "x-upsert": "true",
    },
    body,
  });

  if (!response.ok) {
    const text = await response.text();
    const detail = text?.trim() ? text.trim() : "empty response";
    throw new Error(`Storage REST upload failed (${response.status}): ${detail}`);
  }
};

export const uploadToStorage = async (
  storageKey: string,
  buffer: Buffer,
  mimeType: string,
  errorLabel: string
): Promise<void> => {
  const { error: uploadError } = await supabaseAdmin.storage
    .from(env.STORAGE_BUCKET)
    .upload(storageKey, buffer, {
      contentType: mimeType,
      upsert: true,
    });

  if (!uploadError) return;

  console.error(`Upload error for ${storageKey}:`, uploadError);
  const message = uploadError.message?.trim() ?? "unknown storage error";
  if (message.includes("Unexpected end of JSON input")) {
    await uploadViaRest(storageKey, buffer, mimeType);
    return;
  }

  const statusCode =
    "statusCode" in uploadError
      ? (uploadError as { statusCode?: number }).statusCode
      : "status" in uploadError
        ? (uploadError as { status?: number }).status
        : undefined;
  const details = [
    message,
    statusCode ? `status ${statusCode}` : null,
    uploadError.name ? `(${uploadError.name})` : null,
  ]
    .filter(Boolean)
    .join(" ");
  throw new Error(`${errorLabel}: ${details}`);
};
