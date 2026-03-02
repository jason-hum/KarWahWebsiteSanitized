import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";
import { prisma } from "../prisma";
import { invalidateProductsCache } from "../products";

export type ProductRow = {
  item_number: string;
  item_description: string;
  inventory_qty?: number | null;
  stocking_unit?: string | null;
  selling_unit?: string | null;
  alt_selling_unit?: string | null;
  selling_price?: string | null; // decimal as string
  alt_selling_price?: string | null; // decimal as string
  alt_factor?: string | null; // decimal as string
  desc_en?: string | null;
  desc_fr?: string | null;
  desc_zh?: string | null;
  category_num?: string | null;
  category_en?: string | null;
  category_fr?: string | null;
  category_zh?: string | null;
  main_en?: string | null;
  detail_en?: string | null;
  brand_en?: string | null;
  pkg_size_en?: string | null;
  main_fr?: string | null;
  detail_fr?: string | null;
  brand_fr?: string | null;
  pkg_size_fr?: string | null;
  main_zh?: string | null;
  detail_zh?: string | null;
  brand_zh?: string | null;
  pkg_size_zh?: string | null;
  photo_file?: string | null;
  tax_status?: string | null;
};

export const headerMap: Record<string, keyof ProductRow> = {
  "item number": "item_number",
  item_number: "item_number",
  "item description": "item_description",
  item_description: "item_description",
  "inventory qty": "inventory_qty",
  inventory_qty: "inventory_qty",
  "stocking unit": "stocking_unit",
  stocking_unit: "stocking_unit",
  "selling unit": "selling_unit",
  selling_unit: "selling_unit",
  "alt selling unit": "alt_selling_unit",
  alt_selling_unit: "alt_selling_unit",
  "selling price": "selling_price",
  selling_price: "selling_price",
  "alt selling price": "alt_selling_price",
  alt_selling_price: "alt_selling_price",
  "alt factor": "alt_factor",
  alt_factor: "alt_factor",
  "desc en": "desc_en",
  desc_en: "desc_en",
  "desc fr": "desc_fr",
  desc_fr: "desc_fr",
  "desc zh": "desc_zh",
  desc_zh: "desc_zh",
  "category num": "category_num",
  category_num: "category_num",
  "category en": "category_en",
  category_en: "category_en",
  "category fr": "category_fr",
  category_fr: "category_fr",
  "category zh": "category_zh",
  category_zh: "category_zh",
  "main en": "main_en",
  main_en: "main_en",
  "detail en": "detail_en",
  detail_en: "detail_en",
  "brand en": "brand_en",
  brand_en: "brand_en",
  "pkg size en": "pkg_size_en",
  pkg_size_en: "pkg_size_en",
  "main fr": "main_fr",
  main_fr: "main_fr",
  "detail fr": "detail_fr",
  detail_fr: "detail_fr",
  "brand fr": "brand_fr",
  brand_fr: "brand_fr",
  "pkg size fr": "pkg_size_fr",
  pkg_size_fr: "pkg_size_fr",
  "main zh": "main_zh",
  main_zh: "main_zh",
  "detail zh": "detail_zh",
  detail_zh: "detail_zh",
  "brand zh": "brand_zh",
  brand_zh: "brand_zh",
  "pkg size zh": "pkg_size_zh",
  pkg_size_zh: "pkg_size_zh",
  "photo file": "photo_file",
  photo_file: "photo_file",
  "tax status": "tax_status",
  tax_status: "tax_status",
};

export const requiredHeaders: (keyof ProductRow)[] = [
  "item_number",
  "item_description",
];

const intFields = new Set<keyof ProductRow>(["inventory_qty"]);
const decimalFields = new Set<keyof ProductRow>([
  "selling_price",
  "alt_selling_price",
  "alt_factor",
]);

export type ParseResult = {
  rows: ProductRow[];
  errors: string[];
  missingRequired: (keyof ProductRow)[];
  sheetName: string;
};

const key = (s: unknown) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\s*[-_/]\s*/g, " ")
    .trim();

const toInt = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(/[, ]/g, ""));
  return Number.isInteger(n) ? n : NaN;
};

const toDec = (v: unknown): string | null => {
  if (v === null || v === undefined || v === "") return null;
  const s = String(v).replace(/[, ]/g, "").trim();
  if (!s) return null;
  const cleaned = s.replace(/^[^\d-]+/, "").replace(/%$/, "");
  if (!/^[-+]?\d+(\.\d+)?$/.test(cleaned)) return null;
  return cleaned;
};

const toTaxStatus = (v: unknown): string | null => {
  if (v === null || v === undefined || v === "") return null;
  const s = String(v).trim();
  if (!s) return null;
  const n = Number(s);
  if (Number.isInteger(n) && (n === 0 || n === 1)) return String(n);
  return null;
};

const parseMatrix = (matrix: unknown[][], sheetName: string): ParseResult => {
  const rawHdrs = (matrix[0] ?? []).map((h) => key(h));
  const mappedHdrs: (keyof ProductRow | null)[] = rawHdrs.map(
    (h) => headerMap[h] ?? null
  );

  const missingRequired = requiredHeaders.filter(
    (req) => !mappedHdrs.includes(req)
  );

  const rows: ProductRow[] = [];
  const errors: string[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const line = matrix[r] ?? [];
    const obj: Record<string, unknown> = {};

    for (let c = 0; c < mappedHdrs.length; c++) {
      const fld = mappedHdrs[c];
      if (!fld) continue;
      obj[fld] = line[c];
    }

    const rowId = `row ${r + 1}`;

    const item_number = String(obj.item_number ?? "").trim();
    const item_description = String(obj.item_description ?? "").trim();
    if (!item_number || !item_description) {
      errors.push(`${rowId}: missing required item_number or item_description`);
      continue;
    }

    const tax_status = toTaxStatus(obj.tax_status);
    if (
      obj.tax_status !== null &&
      obj.tax_status !== undefined &&
      obj.tax_status !== "" &&
      tax_status === null
    ) {
      errors.push(`${rowId}: tax_status must be 0 or 1`);
    }

    const row: ProductRow = {
      item_number,
      item_description,
      stocking_unit: obj.stocking_unit?.toString().trim() || null,
      selling_unit: obj.selling_unit?.toString().trim() || null,
      alt_selling_unit: obj.alt_selling_unit?.toString().trim() || null,
      desc_en: obj.desc_en?.toString().trim() || null,
      desc_fr: obj.desc_fr?.toString().trim() || null,
      desc_zh: obj.desc_zh?.toString().trim() || null,
      category_num: obj.category_num?.toString().trim() || null,
      category_en: obj.category_en?.toString().trim() || null,
      category_fr: obj.category_fr?.toString().trim() || null,
      category_zh: obj.category_zh?.toString().trim() || null,
      main_en: obj.main_en?.toString().trim() || null,
      detail_en: obj.detail_en?.toString().trim() || null,
      brand_en: obj.brand_en?.toString().trim() || null,
      pkg_size_en: obj.pkg_size_en?.toString().trim() || null,
      main_fr: obj.main_fr?.toString().trim() || null,
      detail_fr: obj.detail_fr?.toString().trim() || null,
      brand_fr: obj.brand_fr?.toString().trim() || null,
      pkg_size_fr: obj.pkg_size_fr?.toString().trim() || null,
      main_zh: obj.main_zh?.toString().trim() || null,
      detail_zh: obj.detail_zh?.toString().trim() || null,
      brand_zh: obj.brand_zh?.toString().trim() || null,
      pkg_size_zh: obj.pkg_size_zh?.toString().trim() || null,
      photo_file: obj.photo_file?.toString().trim() || null,
      tax_status,
    };

    for (const fld of intFields) {
      const n = toInt(obj[fld]);
      if (Number.isNaN(n)) {
        errors.push(`${rowId}: ${String(fld)} must be an integer`);
      } else {
        (row as Record<keyof ProductRow, unknown>)[fld] = n;
      }
    }

    for (const fld of decimalFields) {
      const d = toDec(obj[fld]);
      if (
        obj[fld] !== null &&
        obj[fld] !== undefined &&
        obj[fld] !== "" &&
        d === null
      ) {
        errors.push(`${rowId}: ${String(fld)} is not a valid decimal`);
      } else {
        (row as Record<keyof ProductRow, unknown>)[fld] = d;
      }
    }

    rows.push(row);
  }

  return { rows, errors, missingRequired, sheetName };
};

export const parseProductWorkbookFromBuffer = (
  buffer: Buffer,
  sourceName = "workbook"
): ParseResult => {
  const wb = XLSX.read(buffer, { type: "buffer" });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    throw new Error(`${sourceName}: no sheets found`);
  }
  const ws = wb.Sheets[sheetName];
  const matrix: unknown[][] = XLSX.utils.sheet_to_json(ws, {
    header: 1,
    defval: null,
    raw: false,
    blankrows: false,
  });
  if (!matrix.length) {
    throw new Error(`${sourceName}: sheet "${sheetName}" is empty`);
  }
  return parseMatrix(matrix, sheetName);
};

export const parseProductWorkbookFromPath = (xlsxPath: string): ParseResult => {
  const wb = XLSX.readFile(xlsxPath);
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    throw new Error(`no sheets found in workbook ${xlsxPath}`);
  }
  const ws = wb.Sheets[sheetName];
  const matrix: unknown[][] = XLSX.utils.sheet_to_json(ws, {
    header: 1,
    defval: null,
    raw: false,
    blankrows: false,
  });
  if (!matrix.length) {
    throw new Error(`sheet "${sheetName}" in ${xlsxPath} is empty`);
  }
  return parseMatrix(matrix, sheetName);
};

type ImportProgressOptions = {
  onProgress?: (units: number) => void;
};

export const importProductRows = async (
  rows: ProductRow[],
  options?: ImportProgressOptions
) => {
  const chunk = 250;
  for (let i = 0; i < rows.length; i += chunk) {
    const slice = rows.slice(i, i + chunk);
    await prisma.$transaction(
      slice.map((r) =>
        prisma.product.upsert({
          where: { item_number: r.item_number },
          create: {
            item_number: r.item_number,
            item_description: r.item_description,
            inventory_qty: r.inventory_qty ?? null,
            stocking_unit: r.stocking_unit ?? null,
            selling_unit: r.selling_unit ?? null,
            alt_selling_unit: r.alt_selling_unit ?? null,
            selling_price: r.selling_price ?? "0.00",
            alt_selling_price: r.alt_selling_price,
            alt_factor: r.alt_factor,
            desc_en: r.desc_en,
            desc_fr: r.desc_fr,
            desc_zh: r.desc_zh,
            category_num: r.category_num,
            category_en: r.category_en,
            category_fr: r.category_fr,
            category_zh: r.category_zh,
            main_en: r.main_en,
            detail_en: r.detail_en,
            brand_en: r.brand_en,
            pkg_size_en: r.pkg_size_en,
            main_fr: r.main_fr,
            detail_fr: r.detail_fr,
            brand_fr: r.brand_fr,
            pkg_size_fr: r.pkg_size_fr,
            main_zh: r.main_zh,
            detail_zh: r.detail_zh,
            brand_zh: r.brand_zh,
            pkg_size_zh: r.pkg_size_zh,
            tax_status: r.tax_status,
          },
          update: {
            item_description: r.item_description,
            inventory_qty: r.inventory_qty ?? null,
            stocking_unit: r.stocking_unit ?? null,
            selling_unit: r.selling_unit ?? null,
            alt_selling_unit: r.alt_selling_unit ?? null,
            ...(r.selling_price !== null && { selling_price: r.selling_price }),
            ...(r.alt_selling_price !== null && { alt_selling_price: r.alt_selling_price }),
            ...(r.alt_factor !== null && { alt_factor: r.alt_factor }),
            desc_en: r.desc_en,
            desc_fr: r.desc_fr,
            desc_zh: r.desc_zh,
            category_num: r.category_num,
            category_en: r.category_en,
            category_fr: r.category_fr,
            category_zh: r.category_zh,
            main_en: r.main_en,
            detail_en: r.detail_en,
            brand_en: r.brand_en,
            pkg_size_en: r.pkg_size_en,
            main_fr: r.main_fr,
            detail_fr: r.detail_fr,
            brand_fr: r.brand_fr,
            pkg_size_fr: r.pkg_size_fr,
            main_zh: r.main_zh,
            detail_zh: r.detail_zh,
            brand_zh: r.brand_zh,
            pkg_size_zh: r.pkg_size_zh,
            photo_file: r.photo_file,
            tax_status: r.tax_status,
          },
        })
      )
    );
    options?.onProgress?.(slice.length);
  }
  
  // Invalidate cache after import completes
  invalidateProductsCache();
  
  return { imported: rows.length };
};

export const importProductsFromPath = async (xlsxPath: string) => {
  const parseResult = parseProductWorkbookFromPath(xlsxPath);
  if (parseResult.missingRequired.length) {
    throw new Error(
      `missing required columns: ${parseResult.missingRequired.join(", ")}`
    );
  }
  const importResult = await importProductRows(parseResult.rows);
  return { ...parseResult, ...importResult };
};

export const saveExcelBuffer = (buffer: Buffer, destPath: string) => {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, buffer);
};
