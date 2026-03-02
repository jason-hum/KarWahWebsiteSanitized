import fs from "node:fs";
import path from "node:path";
import {
  importProductRows,
  parseProductWorkbookFromBuffer,
  saveExcelBuffer,
} from "@/lib/import/products";
import { importCustomerRows, parseCustomerWorkbookFromBuffer } from "@/lib/import/customers";
import { UploadProgressHooks } from "@/lib/admin/upload-progress";
import { supabaseAdmin } from "@/lib/supabase.admin.server";
import { getPublicUrl } from "@/lib/supabase.public";
import { env } from "@/lib/env";

const PROJECT_ROOT = process.cwd();
const dataDir = path.join(PROJECT_ROOT, "data");
const excelArchiveDir = path.join(dataDir, "uploads", "excel");
const latestProductsPath = path.join(dataDir, "products.xlsx");
const latestCustomersPath = path.join(dataDir, "customers.xlsx");
const EXCEL_STORAGE_PREFIX = "miscellaneous";
const PRODUCT_LATEST_PREFIX = "products-latest";
const CUSTOMER_LATEST_PREFIX = "customers-latest";

const ensureDir = (dir: string) => fs.promises.mkdir(dir, { recursive: true });

const sanitizeFileBaseName = (value: string, fallback: string) => {
  const normalized = String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);
  return normalized || fallback;
};

const makeHttpError = (message: string, status = 400) => {
  const error = new Error(message) as Error & { status?: number };
  error.status = status;
  return error;
};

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

const uploadToStorage = async (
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

const getExcelMimeType = (extension: string, fallback?: string) => {
  const normalized = extension.replace(".", "").toLowerCase();
  if (fallback && fallback.includes("sheet")) {
    return fallback;
  }
  switch (normalized) {
    case "xlsx":
      return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    case "xls":
      return "application/vnd.ms-excel";
    default:
      return fallback || "application/octet-stream";
  }
};

const buildExcelStorageKeys = (
  fileType: "products" | "customers",
  baseName: string,
  extension: string
) => {
  const normalizedExt = extension.startsWith(".")
    ? extension.toLowerCase()
    : `.${extension.toLowerCase()}`;
  const archiveName = `${Date.now()}-${baseName}${normalizedExt}`;
  return {
    archiveKey: `${EXCEL_STORAGE_PREFIX}/${fileType}-${archiveName}`,
    latestKey: `${EXCEL_STORAGE_PREFIX}/${fileType}-latest${normalizedExt}`,
  };
};

const getLatestExcelUrl = async (prefix: string) => {
  const { data, error } = await supabaseAdmin.storage
    .from(env.STORAGE_BUCKET)
    .list(EXCEL_STORAGE_PREFIX, { search: prefix });

  if (error) {
    throw new Error(`Failed to fetch latest Excel upload: ${error.message}`);
  }

  const matches = (data ?? []).filter((item) => item.name.startsWith(prefix));
  if (!matches.length) return null;

  matches.sort((a, b) => {
    const aTime = Date.parse(a.updated_at || a.created_at || "") || 0;
    const bTime = Date.parse(b.updated_at || b.created_at || "") || 0;
    return bTime - aTime;
  });

  return getPublicUrl(env.STORAGE_BUCKET, `${EXCEL_STORAGE_PREFIX}/${matches[0].name}`);
};

export const getLatestProductExcelUrl = async () =>
  getLatestExcelUrl(PRODUCT_LATEST_PREFIX);

export const getLatestCustomerExcelUrl = async () =>
  getLatestExcelUrl(CUSTOMER_LATEST_PREFIX);

export type ExcelUploadSummary = {
  fileType: 'products' | 'customers';
  fileName: string;
  size: number;
  sheetName: string;
  rowCount: number;
  errorCount: number;
  errors: string[];
  savedAs: string;
  latestUrl: string;
  imported: number;
};

export const handleProductExcelUpload = async (
  file: File,
  options?: UploadProgressHooks
): Promise<ExcelUploadSummary> => {
  const buffer = Buffer.from(await file.arrayBuffer());
  const result = parseProductWorkbookFromBuffer(buffer, file.name);
  if (result.missingRequired.length) {
    throw makeHttpError(
      `missing required columns: ${result.missingRequired.join(", ")}`,
      400
    );
  }
  options?.onPrepared?.({ validCount: result.rows.length });
  const importResult = await importProductRows(result.rows, {
    onProgress: options?.onProgress,
  });

  const extension = path.extname(file.name) || ".xlsx";
  const baseName = sanitizeFileBaseName(
    path.basename(file.name, extension),
    "products-workbook"
  );
  const { archiveKey, latestKey } = buildExcelStorageKeys("products", baseName, extension);
  const mimeType = getExcelMimeType(extension, file.type);

  // Save locally only in development (filesystem is read-only on Vercel)
  if (process.env.NODE_ENV === "development") {
    await ensureDir(excelArchiveDir);
    const archiveName = `${Date.now()}-${baseName}${extension}`;
    const archivePath = path.join(excelArchiveDir, archiveName);
    saveExcelBuffer(buffer, archivePath);
    saveExcelBuffer(buffer, latestProductsPath);
  }

  await uploadToStorage(
    archiveKey,
    buffer,
    mimeType,
    "Failed to upload product Excel archive"
  );
  await uploadToStorage(
    latestKey,
    buffer,
    mimeType,
    "Failed to upload latest product Excel"
  );
  const archiveUrl = getPublicUrl(env.STORAGE_BUCKET, archiveKey);
  const latestUrl = getPublicUrl(env.STORAGE_BUCKET, latestKey);

  return {
    fileType: 'products',
    fileName: file.name,
    size: file.size,
    sheetName: result.sheetName,
    rowCount: result.rows.length,
    errorCount: result.errors.length,
    errors: result.errors,
    savedAs: archiveUrl,
    latestUrl,
    imported: importResult.imported,
  };
};

export const handleCustomerExcelUpload = async (
  file: File,
  options?: UploadProgressHooks
): Promise<ExcelUploadSummary> => {
  const buffer = Buffer.from(await file.arrayBuffer());
  const result = parseCustomerWorkbookFromBuffer(buffer, file.name);
  if (result.missingRequired.length) {
    throw makeHttpError(
      `missing required columns: ${result.missingRequired.join(", ")}`,
      400
    );
  }
  options?.onPrepared?.({ validCount: result.rows.length });
  const importResult = await importCustomerRows(result.rows, {
    onProgress: options?.onProgress,
  });

  const extension = path.extname(file.name) || ".xlsx";
  const baseName = sanitizeFileBaseName(
    path.basename(file.name, extension),
    "customers-workbook"
  );
  const { archiveKey, latestKey } = buildExcelStorageKeys("customers", baseName, extension);
  const mimeType = getExcelMimeType(extension, file.type);

  // Save locally only in development (filesystem is read-only on Vercel)
  if (process.env.NODE_ENV === "development") {
    await ensureDir(excelArchiveDir);
    const archiveName = `${Date.now()}-${baseName}${extension}`;
    const archivePath = path.join(excelArchiveDir, archiveName);
    saveExcelBuffer(buffer, archivePath);
    saveExcelBuffer(buffer, latestCustomersPath);
  }

  await uploadToStorage(
    archiveKey,
    buffer,
    mimeType,
    "Failed to upload customer Excel archive"
  );
  await uploadToStorage(
    latestKey,
    buffer,
    mimeType,
    "Failed to upload latest customer Excel"
  );
  const archiveUrl = getPublicUrl(env.STORAGE_BUCKET, archiveKey);
  const latestUrl = getPublicUrl(env.STORAGE_BUCKET, latestKey);

  return {
    fileType: 'customers',
    fileName: file.name,
    size: file.size,
    sheetName: result.sheetName,
    rowCount: result.rows.length,
    errorCount: result.errors.length,
    errors: result.errors,
    savedAs: archiveUrl,
    latestUrl,
    imported: importResult.imported,
  };
};

// Backward compatibility alias
export const handleExcelUpload = handleProductExcelUpload;
