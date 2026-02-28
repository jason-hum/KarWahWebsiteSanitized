import * as XLSX from "xlsx";
import { prisma } from "../prisma";

export type CustomerRow = {
  active?: boolean | null;
  control_account?: string | null;
  terms_code?: string | null;
  customer_number?: number | null;
  customer_name_1?: string | null;
  customer_name_2?: string | null;
  street_1?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  zip_postal_code?: string | null;
  telephone?: string | null;
  fax?: string | null;
  contact?: string | null;
  contact_email?: string | null;
  salesperson?: string | null;
  report_group?: string | null;
  territory?: string | null;
};

export const headerMap: Record<string, keyof CustomerRow> = {
  "active": "active",
  "active?": "active",
  "control account": "control_account",
  "controlaccount": "control_account",
  "terms code": "terms_code",
  "termscode": "terms_code",
  "customer number": "customer_number",
  "customernumber": "customer_number",
  "customer name 1": "customer_name_1",
  "customername1": "customer_name_1",
  "customer name 2": "customer_name_2",
  "customername2": "customer_name_2",
  "street 1": "street_1",
  "street1": "street_1",
  "city": "city",
  "state": "state",
  "country": "country",
  "zip postal code": "zip_postal_code",
  "zip/postal code": "zip_postal_code",
  "zippostalcode": "zip_postal_code",
  "zip": "zip_postal_code",
  "postal code": "zip_postal_code",
  "telephone": "telephone",
  "phone": "telephone",
  "fax": "fax",
  "contact": "contact",
  "contact email": "contact_email",
  "contactemail": "contact_email",
  "email": "contact_email",
  "salesperson": "salesperson",
  "sales person": "salesperson",
  "report group": "report_group",
  "reportgroup": "report_group",
  "territory": "territory",
};

export const requiredHeaders: (keyof CustomerRow)[] = ["customer_number"];

const key = (s: unknown) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\s*[-_/]\s*/g, " ")
    .trim();

const toBool = (v: unknown): boolean | null => {
  if (v === null || v === undefined || v === "") return null;
  const s = String(v).toLowerCase().trim();
  if (["true", "yes", "y", "t", "1"].includes(s)) return true;
  if (["false", "no", "n", "f", "0"].includes(s)) return false;
  return null;
};

const toInt = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(/[, ]/g, ""));
  return Number.isInteger(n) ? n : null;
};

const toString = (v: unknown): string | null => {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
};

const buildAddress = (row: CustomerRow): string | null => {
  const parts: string[] = [];
  if (row.street_1) parts.push(row.street_1);
  if (row.city) parts.push(row.city);
  if (row.state) parts.push(row.state);
  if (row.country) parts.push(row.country);
  if (row.zip_postal_code) parts.push(row.zip_postal_code);
  return parts.length > 0 ? parts.join(", ") : null;
};

export type ParseResult = {
  rows: CustomerRow[];
  errors: string[];
  missingRequired: (keyof CustomerRow)[];
  sheetName: string;
};

const parseMatrix = (matrix: unknown[][], sheetName: string): ParseResult => {
  const rawHdrs = (matrix[0] ?? []).map((h) => key(h));
  const mappedHdrs: (keyof CustomerRow | null)[] = rawHdrs.map(
    (h) => headerMap[h] ?? null
  );

  const missingRequired = requiredHeaders.filter(
    (req) => !mappedHdrs.includes(req)
  );

  const rows: CustomerRow[] = [];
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

    const customer_number = toInt(obj.customer_number);
    if (!customer_number) {
      errors.push(`${rowId}: missing or invalid customer_number`);
      continue;
    }

    const row: CustomerRow = {
      customer_number,
      active: toBool(obj.active),
      control_account: toString(obj.control_account),
      terms_code: toString(obj.terms_code),
      customer_name_1: toString(obj.customer_name_1),
      customer_name_2: toString(obj.customer_name_2),
      street_1: toString(obj.street_1),
      city: toString(obj.city),
      state: toString(obj.state),
      country: toString(obj.country),
      zip_postal_code: toString(obj.zip_postal_code),
      telephone: toString(obj.telephone),
      fax: toString(obj.fax),
      contact: toString(obj.contact),
      contact_email: toString(obj.contact_email),
      salesperson: toString(obj.salesperson),
      report_group: toString(obj.report_group),
      territory: toString(obj.territory),
    };

    // Optional email validation
    if (row.contact_email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(row.contact_email)) {
        errors.push(`${rowId}: invalid email format for contact_email`);
      }
    }

    rows.push(row);
  }

  return { rows, errors, missingRequired, sheetName };
};

export const parseCustomerWorkbookFromBuffer = (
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

type CustomerImportProgressOptions = {
  onProgress?: (units: number) => void;
};

export const importCustomerRows = async (
  rows: CustomerRow[],
  options?: CustomerImportProgressOptions
) => {
  const chunk = 50; // Smaller chunks since we're doing lookups
  let imported = 0;

  for (let i = 0; i < rows.length; i += chunk) {
    const slice = rows.slice(i, i + chunk);
    
    // Get all customer numbers in this slice
    const customerNumbers = slice
      .map(r => r.customer_number)
      .filter((n): n is number => n !== null && n !== undefined);
    
    // Find existing customers in one query
    const existingCustomers = await prisma.customer.findMany({
      where: { kw_customer_id: { in: customerNumbers } },
      select: { id: true, kw_customer_id: true },
    });
    
    // Create a map for quick lookup
    const existingMap = new Map(
      existingCustomers.map(c => [c.kw_customer_id, c.id])
    );
    
    // Build operations for transaction
    const operations = slice
      .filter(r => r.customer_number !== null && r.customer_number !== undefined)
      .map(r => {
        const customerData = {
          kw_customer_id: r.customer_number!,
          name: r.customer_name_1 ?? null,
          address: buildAddress(r),
          isActive: r.active ?? true,
          controlAccount: r.control_account,
          termsCode: r.terms_code,
          name1: r.customer_name_1,
          name2: r.customer_name_2,
          street1: r.street_1,
          city: r.city,
          state: r.state,
          country: r.country,
          zipPostalCode: r.zip_postal_code,
          telephone: r.telephone,
          fax: r.fax,
          contactName: r.contact,
          contactEmail: r.contact_email,
          salesperson: r.salesperson,
          reportGroup: r.report_group,
          territory: r.territory,
        };

        const existingId = existingMap.get(r.customer_number!);
        
        if (existingId) {
          // Update existing customer
          return prisma.customer.update({
            where: { id: existingId },
            data: customerData,
          });
        } else {
          // Create new customer
          return prisma.customer.create({
            data: customerData,
          });
        }
      });
    
    // Execute all operations in a transaction
    if (operations.length > 0) {
      await prisma.$transaction(operations);
      imported += operations.length;
      options?.onProgress?.(operations.length);
    }
  }

  return { imported };
};
