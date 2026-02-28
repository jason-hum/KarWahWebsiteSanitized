// scripts/import_products.ts
// run: npx ts-node scripts/import_products.ts [path/to/file.xlsx]
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import {
  importProductRows,
  parseProductWorkbookFromPath,
} from "../lib/import/products";
import { prisma } from "../lib/prisma";

const DEFAULT_PATH = "data/products.xlsx";

export const runImportFromPath = async (xlsxPath: string) => {
  const parsed = parseProductWorkbookFromPath(xlsxPath);

  if (parsed.missingRequired.length) {
    throw new Error(
      `missing required columns: ${parsed.missingRequired.join(", ")}`
    );
  }

  if (parsed.errors.length) {
    console.error(`found ${parsed.errors.length} error(s); showing first 20:`);
    parsed.errors.slice(0, 20).forEach((e) => console.error(`- ${e}`));
  }

  console.log(
    `parsed ${parsed.rows.length} candidate rows from "${parsed.sheetName}" (${xlsxPath})`
  );

  const result = await importProductRows(parsed.rows);
  console.log(`upserted ${result.imported} rows`);

  return { ...parsed, ...result };
};

async function main() {
  const inputArg = process.argv[2];
  const xlsxPath = path.resolve(inputArg || DEFAULT_PATH);

  if (!fs.existsSync(xlsxPath)) {
    console.error(`input file not found at ${xlsxPath}`);
    console.error(
      "usage: npx ts-node scripts/import_products.ts path/to/file.xlsx"
    );
    process.exit(1);
  }

  await runImportFromPath(xlsxPath);

  console.log("done");
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});

