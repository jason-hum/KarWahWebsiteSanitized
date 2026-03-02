// scripts/sync_product_photos.ts
// run: npx ts-node scripts/sync_product_photos.ts
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { prisma } from "../lib/prisma";

const photosDir = path.resolve("public/product_photos");
const thumbsDir = path.resolve("public/thumbs");
const nameRegex = /^([A-Za-z0-9_-]+)\.(jpe?g|png|webp)$/i;

const toJpgFilename = (item: string) => `${item}.jpg`;
const toThumbUrl = (item: string) => `/thumbs/${item}.webp`;

const ensureDirs = () => {
  fs.mkdirSync(photosDir, { recursive: true });
  fs.mkdirSync(thumbsDir, { recursive: true });
};

const processImage = async (
  itemNumber: string,
  buffer: Buffer
) => {
  const jpgPath = path.join(photosDir, toJpgFilename(itemNumber));
  const thumbPath = path.join(thumbsDir, `${itemNumber}.webp`);

  // Process full image as JPEG
  await sharp(buffer)
    .jpeg({ quality: 80 })
    .toFile(jpgPath);

  // Process thumbnail as WebP
  await sharp(buffer)
    .resize(200, 200, {
      fit: "cover",
      position: "center",
    })
    .webp({ quality: 70 })
    .toFile(thumbPath);

  // use updateMany to avoid throwing when the product doesn't exist
  const res = await prisma.product.updateMany({
    where: { item_number: itemNumber },
    data: {
      photo_file: toJpgFilename(itemNumber),
      thumb_url: toThumbUrl(itemNumber),
    },
  });

  return res.count > 0 ? res.count : null;
};

async function main() {
  try {
    ensureDirs();

    if (!fs.existsSync(photosDir)) {
      console.error(`photos directory not found at ${photosDir}`);
      process.exit(1);
    }

    const files = fs.readdirSync(photosDir);
    let processed = 0;
    let skipped = 0;
    let missingProduct = 0;

    for (const file of files) {
      const match = file.match(nameRegex);
      if (!match) {
        skipped += 1;
        continue;
      }

      const itemNumber = match[1];
      const buffer = fs.readFileSync(path.join(photosDir, file));

      const updatedCount = await processImage(itemNumber, buffer);
      if (!updatedCount) {
        missingProduct += 1;
        continue;
      }

      processed += 1;
      if (processed % 25 === 0) {
        console.log(`processed ${processed} images...`);
      }
    }

    console.log(
      `done. processed=${processed}, skipped=${skipped}, missing_product=${missingProduct}`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});

