// run: npx ts-node scripts/upload_thumbs_to_storage.ts
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { prisma } from "../lib/prisma";
import { supabaseAdmin } from "../lib/supabase.admin.server";
import { getPublicUrl } from "../lib/supabase.public";
import { env } from "../lib/env";

const thumbsDir = path.resolve("public/thumbs");
const allowedExt = /\.webp$/i;
const fallbackName = "no_image_found.webp";

const toBase = (value: string) =>
  path.basename(value, path.extname(value)).trim().toLowerCase();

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
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      "Content-Type": mimeType,
      "x-upsert": "true",
    },
    body: new Uint8Array(buffer),
  });

  if (!response.ok) {
    const text = await response.text();
    const detail = text?.trim() ? text.trim() : "empty response";
    throw new Error(`Storage REST upload failed (${response.status}): ${detail}`);
  }
};

const uploadToStorage = async (
  storageKey: string,
  buffer: Buffer,
  mimeType: string
) => {
  const { error: uploadError } = await supabaseAdmin.storage
    .from(env.STORAGE_BUCKET)
    .upload(storageKey, buffer, {
      contentType: mimeType,
      upsert: true,
    });

  if (!uploadError) return;

  const message = uploadError.message?.trim() ?? "unknown storage error";
  if (message.includes("Unexpected end of JSON input")) {
    await uploadViaRest(storageKey, buffer, mimeType);
    return;
  }

  const details = [
    message,
    uploadError.name ? `(${uploadError.name})` : null,
  ]
    .filter(Boolean)
    .join(" ");
  throw new Error(`Upload failed: ${details}`);
};

async function main() {
  if (!fs.existsSync(thumbsDir)) {
    throw new Error(`thumbs directory not found at ${thumbsDir}`);
  }

  const products = await prisma.product.findMany({
    select: { item_number: true, photo_file: true },
  });

  const nameToItem = new Map<string, string>();
  for (const p of products) {
    const candidates = [];
    if (p.photo_file) candidates.push(toBase(p.photo_file));
    candidates.push(toBase(p.item_number));
    for (const candidate of candidates) {
      if (candidate && !nameToItem.has(candidate)) {
        nameToItem.set(candidate, p.item_number);
      }
    }
  }

  const files = fs.readdirSync(thumbsDir).filter((f) => allowedExt.test(f));
  let uploaded = 0;
  let skipped = 0;
  let missingProduct = 0;

  for (const file of files) {
    if (file.toLowerCase() === fallbackName) {
      skipped += 1;
      continue;
    }

    const base = toBase(file);
    const itemNumber = nameToItem.get(base);
    if (!itemNumber) {
      missingProduct += 1;
      continue;
    }

    const buffer = fs.readFileSync(path.join(thumbsDir, file));
    const storageKey = `products/${itemNumber}/thumbs/0.webp`;
    await uploadToStorage(storageKey, buffer, "image/webp");

    const publicUrl = getPublicUrl(env.STORAGE_BUCKET, storageKey);
    await prisma.product.update({
      where: { item_number: itemNumber },
      data: { thumb_url: publicUrl },
    });

    uploaded += 1;
    if (uploaded % 50 === 0) {
      console.log(`uploaded ${uploaded} thumbs...`);
    }
  }

  console.log(
    `done. uploaded=${uploaded}, skipped=${skipped}, missing_product=${missingProduct}`
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
