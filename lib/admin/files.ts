import path from "node:path";
import JSZip from "jszip";
import sharp from "sharp";
import {
  importProductRows,
  parseProductWorkbookFromBuffer,
  saveExcelBuffer,
} from "@/lib/import/products";
import { supabaseAdmin } from "@/lib/supabase.admin.server";
import { getPublicUrl } from "@/lib/supabase.public";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { uploadToStorage } from "@/lib/admin/storage";
import { UploadProgressHooks } from "@/lib/admin/upload-progress";

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const THUMBNAIL_SIZE = 200;
const THUMBNAIL_QUALITY = 70;
const THUMBNAIL_DIR = "thumbs";
const THUMBNAIL_EXT = "webp";
const MAGIC_BYTES: Record<string, number[]> = {
  jpg: [0xff, 0xd8, 0xff],
  png: [0x89, 0x50, 0x4e, 0x47],
  webp: [0x52, 0x49, 0x46, 0x46],
};

// Matches: item_number.ext or item_number__1.ext or item_number__2.ext
const photoNameRegex = /^([A-Za-z0-9_-]+?)(?:__(\d+))?\.(jpe?g|png|webp)$/i;

type ParsedPhotoName = {
  itemNumber: string;
  index: number; // 0 for no suffix, 1+ for __1, __2, etc.
  ext: string;
};

const parsePhotoFileName = (value: string): ParsedPhotoName | null => {
  const name = path.basename(value ?? "").trim();
  if (!name) return null;
  const match = name.match(photoNameRegex);
  if (!match) return null;
  
  const itemNumber = match[1];
  const index = match[2] ? parseInt(match[2], 10) : 0;
  const ext = match[3].toLowerCase() === "jpeg" ? "jpg" : match[3].toLowerCase();
  
  return { itemNumber, index, ext };
};

const createThumbnailWebp = async (buffer: Buffer): Promise<Buffer> => {
  return await sharp(buffer)
    .resize(THUMBNAIL_SIZE, THUMBNAIL_SIZE, {
      fit: "cover",
      position: "center",
    })
    .webp({ quality: THUMBNAIL_QUALITY })
    .toBuffer();
};

const bufferMatchesExtension = (buffer: Buffer, ext: string): boolean => {
  const pattern = MAGIC_BYTES[ext];
  if (!pattern || buffer.length < pattern.length) {
    return false;
  }
  return pattern.every((byte, index) => buffer[index] === byte);
};

const sanitizeMimeType = (mimeType: string | undefined, ext: string): boolean => {
  if (!mimeType) return true;
  const normalized = mimeType.toLowerCase();
  return normalized.startsWith("image/") && normalized === getMimeType(ext);
};

const getMimeType = (ext: string): string => {
  switch (ext) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    default:
      return "image/jpeg";
  }
};

const getThumbStorageKey = (parsed: ParsedPhotoName): string =>
  `products/${parsed.itemNumber}/${THUMBNAIL_DIR}/${parsed.index}.${THUMBNAIL_EXT}`;

const isThumbZipEntry = (entryName: string): boolean => {
  const normalized = entryName.replace(/\\/g, "/").toLowerCase();
  const segments = normalized.split("/").filter(Boolean);
  return segments.includes(THUMBNAIL_DIR.toLowerCase());
};

export type PhotoUploadSummary = {
  processed: number;
  invalidFiles: string[];
  missingProducts: string[];
  createdCount: number;
  replacedCount: number;
};

/**
 * Upload a single photo to Supabase storage and create ProductImage record
 */
const uploadPhoto = async (
  parsed: ParsedPhotoName,
  buffer: Buffer,
  mimeHint?: string
): Promise<{ created: boolean; replaced: boolean; missing: boolean }> => {
  // 1. Check if product exists
  const product = await prisma.product.findUnique({
    where: { item_number: parsed.itemNumber },
  });

  if (!product) {
    return { created: false, replaced: false, missing: true };
  }

  // 2. Determine storage key - using stable keys for easy overwrites
  // e.g., products/ABC123/0.jpg, products/ABC123/1.jpg
  const storageKey = `products/${parsed.itemNumber}/${parsed.index}.${parsed.ext}`;
  const mimeType = getMimeType(parsed.ext);

  if (!sanitizeMimeType(mimeHint, parsed.ext)) {
    throw new Error(`Unsupported MIME type for ${parsed.itemNumber}`);
  }

  // 3. Upload to Supabase storage (upsert = true to overwrite)
  await uploadToStorage(
    storageKey,
    buffer,
    mimeType,
    `Failed to upload ${parsed.itemNumber}`
  );

  const thumbBuffer = await createThumbnailWebp(buffer);
  const thumbStorageKey = getThumbStorageKey(parsed);
  await uploadToStorage(
    thumbStorageKey,
    thumbBuffer,
    "image/webp",
    `Failed to upload thumbnail for ${parsed.itemNumber}`
  );

  // 4. Get public URL
  const publicUrl = getPublicUrl(env.STORAGE_BUCKET, storageKey);
  const thumbUrl = getPublicUrl(env.STORAGE_BUCKET, thumbStorageKey);

  // 5. Check if ProductImage already exists
  const existing = await prisma.productImage.findUnique({
    where: {
      productId_sortOrder: {
        productId: parsed.itemNumber,
        sortOrder: parsed.index,
      },
    },
  });

  if (existing) {
    if (existing.storageKey !== storageKey) {
      const { error: deleteError } = await supabaseAdmin.storage
        .from(env.STORAGE_BUCKET)
        .remove([existing.storageKey]);
      if (deleteError) {
        console.error("Failed to delete old storage object:", deleteError);
      }
    }

    // Update existing record
    await prisma.productImage.update({
      where: { id: existing.id },
      data: {
        storageKey,
        publicUrl,
        mimeType,
        updatedAt: new Date(),
      },
    });
    if (parsed.index === 0) {
      await prisma.product.update({
        where: { item_number: parsed.itemNumber },
        data: { thumb_url: thumbUrl },
      });
    }
    return { created: false, replaced: true, missing: false };
  } else {
    // Create new record
    await prisma.productImage.create({
      data: {
        productId: parsed.itemNumber,
        storageBucket: env.STORAGE_BUCKET,
        storageKey,
        publicUrl,
        mimeType,
        sortOrder: parsed.index,
      },
    });
    if (parsed.index === 0) {
      await prisma.product.update({
        where: { item_number: parsed.itemNumber },
        data: { thumb_url: thumbUrl },
      });
    }
    return { created: true, replaced: false, missing: false };
  }
};

export const savePhotosFromUpload = async (
  files: File[],
  options?: UploadProgressHooks
): Promise<PhotoUploadSummary> => {
  let processed = 0;
  let createdCount = 0;
  let replacedCount = 0;
  const invalidFiles: string[] = [];
  const missingProducts: string[] = [];
  const missingSet = new Set<string>();

  const validFiles: Array<{ file: File; parsed: ParsedPhotoName }> = [];
  for (const file of files) {
    const parsed = parsePhotoFileName(file.name);
    if (!parsed) {
      invalidFiles.push(`${file.name || "<unknown>"} (invalid name format)`);
      continue;
    }
    validFiles.push({ file, parsed });
  }

  options?.onPrepared?.({ validCount: validFiles.length });

  for (const { file, parsed } of validFiles) {
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      invalidFiles.push(`${file.name || "<unknown>"} (exceeds size limit)`);
      options?.onAdjusted?.(-1);
      continue;
    }

    let attemptedDb = false;
    try {
      const buffer = Buffer.from(await file.arrayBuffer());
      if (!bufferMatchesExtension(buffer, parsed.ext)) {
        invalidFiles.push(`${file.name || "<unknown>"} (content does not match extension)`);
        options?.onAdjusted?.(-1);
        continue;
      }

      attemptedDb = true;
      const result = await uploadPhoto(parsed, buffer, file.type);

      if (result.missing) {
        if (!missingSet.has(parsed.itemNumber)) {
          missingProducts.push(parsed.itemNumber);
          missingSet.add(parsed.itemNumber);
        }
      } else {
        processed += 1;
        if (result.created) createdCount += 1;
        if (result.replaced) replacedCount += 1;
      }
    } catch (error) {
      console.error(`Error processing ${file.name}:`, error);
      const message = error instanceof Error && error.message ? error.message : "unknown error";
      invalidFiles.push(`${file.name} (processing error: ${message})`);
    } finally {
      if (attemptedDb) {
        options?.onProgress?.(1);
      }
    }
  }

  return { processed, invalidFiles, missingProducts, createdCount, replacedCount };
};

export const extractPhotosFromZip = async (
  file: File,
  options?: UploadProgressHooks
): Promise<PhotoUploadSummary> => {
  const invalidFiles: string[] = [];
  const missingProducts: string[] = [];
  const missingSet = new Set<string>();
  let processed = 0;
  let createdCount = 0;
  let replacedCount = 0;

  const buffer = Buffer.from(await file.arrayBuffer());
  const zip = await JSZip.loadAsync(buffer);

  const entries = Object.values(zip.files);
  const candidates: Array<{ entry: JSZip.JSZipObject; parsed: ParsedPhotoName }> = [];
  for (const entry of entries) {
    if (entry.dir) continue;

    if (isThumbZipEntry(entry.name)) {
      invalidFiles.push(`${path.basename(entry.name)} (skipped thumbnail file)`);
      continue;
    }

    const parsed = parsePhotoFileName(entry.name);
    if (!parsed) {
      const candidate = path.basename(entry.name);
      if (candidate && !candidate.startsWith(".")) {
        invalidFiles.push(`${candidate} (invalid name format)`);
      }
      continue;
    }

    candidates.push({ entry, parsed });
  }

  options?.onPrepared?.({ validCount: candidates.length });

  for (const { entry, parsed } of candidates) {
    let attemptedDb = false;
    try {
      const content = Buffer.from(await entry.async("uint8array"));
      if (content.length > MAX_IMAGE_SIZE_BYTES) {
        invalidFiles.push(`${entry.name} (exceeds size limit)`);
        options?.onAdjusted?.(-1);
        continue;
      }
      if (!bufferMatchesExtension(content, parsed.ext)) {
        invalidFiles.push(`${path.basename(entry.name)} (content does not match extension)`);
        options?.onAdjusted?.(-1);
        continue;
      }

      attemptedDb = true;
      const result = await uploadPhoto(parsed, content);

      if (result.missing) {
        if (!missingSet.has(parsed.itemNumber)) {
          missingProducts.push(parsed.itemNumber);
          missingSet.add(parsed.itemNumber);
        }
      } else {
        processed += 1;
        if (result.created) createdCount += 1;
        if (result.replaced) replacedCount += 1;
      }
    } catch (error) {
      console.error(`Error processing ${entry.name}:`, error);
      const message = error instanceof Error && error.message ? error.message : "unknown error";
      invalidFiles.push(`${path.basename(entry.name)} (processing error: ${message})`);
    } finally {
      if (attemptedDb) {
        options?.onProgress?.(1);
      }
    }
  }

  return { processed, invalidFiles, missingProducts, createdCount, replacedCount };
};

// Excel upload functions remain unchanged
export { importProductRows, parseProductWorkbookFromBuffer, saveExcelBuffer };
