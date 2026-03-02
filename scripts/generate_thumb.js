// usage: npx ts-node scripts/generate_thumb.js
// - generates webp thumbnails under /public/thumbs
// - updates Product.thumb_url to point at the generated file (or fallback)

import "dotenv/config";
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { prisma } from "../lib/prisma";

const srcDir = path.resolve("public/product_photos");
const destDir = path.resolve("public/thumbs");
const fallbackSource = path.resolve("public/no_image_found.png");
const fallbackThumb = path.join(destDir, "no_image_found.webp");
const fallbackUrl = "/thumbs/no_image_found.webp";

const allowedExt = /\.(jpe?g|png)$/i;

const ensureDir = () => fs.mkdirSync(destDir, { recursive: true });

const toBase = (file) => path.basename(file, path.extname(file)).trim().toLowerCase();

async function createThumb(srcPath, destPath) {
  await sharp(srcPath)
    .resize(200, 200, {
      fit: "contain",
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    })
    .webp({ quality: 70 })
    .toFile(destPath);
}

async function ensureFallbackThumb() {
  if (!fs.existsSync(fallbackSource)) {
    throw new Error(`Fallback source not found at ${fallbackSource}`);
  }

  if (!fs.existsSync(fallbackThumb)) {
    await createThumb(fallbackSource, fallbackThumb);
    console.log("created fallback thumb:", fallbackThumb);
  }
}

async function buildThumbs() {
  const files = fs.readdirSync(srcDir).filter((f) => allowedExt.test(f));
  const map = new Map();

  for (const f of files) {
    const src = path.join(srcDir, f);
    const base = toBase(f);
    const dest = path.join(destDir, `${base}.webp`);
    await createThumb(src, dest);
    map.set(base, `/thumbs/${base}.webp`);
  }

  console.log(`generated ${map.size} thumbnails`);
  return map;
}

async function updateProducts(thumbMap) {
  const products = await prisma.product.findMany({
    select: { item_number: true, photo_file: true },
  });

  const chunkSize = 250;
  let matched = 0;
  let fallbacked = 0;

  for (let i = 0; i < products.length; i += chunkSize) {
    const slice = products.slice(i, i + chunkSize);
    await prisma.$transaction(
      slice.map((p) => {
        const candidates = [];
        if (p.photo_file) candidates.push(toBase(p.photo_file));
        candidates.push(toBase(p.item_number));

        const key = candidates.find((c) => thumbMap.has(c));
        const url = key ? thumbMap.get(key) : fallbackUrl;
        if (key) matched += 1;
        else fallbacked += 1;

        return prisma.product.update({
          where: { item_number: p.item_number },
          data: { thumb_url: url },
        });
      })
    );
    console.log(`updated ${Math.min(i + chunkSize, products.length)} / ${products.length} products`);
  }

  console.log(`thumb_url stats -> matched: ${matched}, fallback: ${fallbacked}`);
}

async function main() {
  ensureDir();
  await ensureFallbackThumb();
  const thumbMap = await buildThumbs();
  await updateProducts(thumbMap);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });