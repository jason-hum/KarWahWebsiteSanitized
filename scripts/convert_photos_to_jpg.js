// usage: npx ts-node scripts/convert_photos_to_jpg.js
// converts all images under public/product_photos to JPG (quality 80)
// keeping the same base filename (e.g., abc.png -> abc.jpg).

import fs from "fs";
import path from "path";
import sharp from "sharp";

const srcDir = path.resolve("public/product_photos");
const allowedExt = /\.(jpe?g|png|webp)$/i;
const quality = 80;

function toJpgPath(file) {
  const base = path.basename(file, path.extname(file));
  return path.join(srcDir, `${base}.jpg`);
}

async function convertFile(file) {
  const srcPath = path.join(srcDir, file);
  const destPath = toJpgPath(file);

  // Skip if dest already exists and is newer
  if (fs.existsSync(destPath)) {
    const srcStat = fs.statSync(srcPath);
    const destStat = fs.statSync(destPath);
    if (destStat.mtimeMs >= srcStat.mtimeMs) return false;
  }

  await sharp(srcPath)
    .jpeg({ quality })
    .toFile(destPath);
    
  return true;
}

async function main() {
  const files = fs.readdirSync(srcDir).filter((f) => allowedExt.test(f));
  let converted = 0;

  for (const f of files) {
    const didConvert = await convertFile(f);
    if (didConvert) converted += 1;
  }

  console.log(`Processed ${files.length} files; converted/updated ${converted}.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });

