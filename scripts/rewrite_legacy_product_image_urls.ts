// scripts/rewrite_legacy_product_image_urls.ts
// run: npx ts-node scripts/rewrite_legacy_product_image_urls.ts [--dry-run]
import "dotenv/config";
import { prisma } from "../lib/prisma";
import { getPublicUrl } from "../lib/supabase.public";

const LEGACY_BUCKET = "product-images";

const hasArg = (value: string) => process.argv.includes(value);
const isDryRun = hasArg("--dry-run");

const requireEnv = () => {
  const storageBucket = process.env.STORAGE_BUCKET;
  const supabaseUrl = process.env.SUPABASE_URL;
  if (!storageBucket || !supabaseUrl) {
    console.error("Missing STORAGE_BUCKET or SUPABASE_URL in environment.");
    process.exit(1);
  }
  return { storageBucket };
};

const rewriteProductImages = async (storageBucket: string) => {
  const legacyImages = await prisma.productImage.findMany({
    where: {
      OR: [
        { storageBucket: LEGACY_BUCKET },
        { publicUrl: { contains: `/${LEGACY_BUCKET}/` } },
      ],
    },
    select: {
      id: true,
      storageKey: true,
      storageBucket: true,
      publicUrl: true,
    },
  });

  let updated = 0;
  for (const image of legacyImages) {
    const nextPublicUrl = getPublicUrl(storageBucket, image.storageKey);
    const needsUpdate =
      image.storageBucket !== storageBucket || image.publicUrl !== nextPublicUrl;

    if (!needsUpdate) continue;

    if (!isDryRun) {
      await prisma.productImage.update({
        where: { id: image.id },
        data: {
          storageBucket,
          publicUrl: nextPublicUrl,
        },
      });
    }

    updated += 1;
  }

  return { matched: legacyImages.length, updated };
};

const rewriteProductThumbs = async (storageBucket: string) => {
  const legacyProducts = await prisma.product.findMany({
    where: {
      thumb_url: { contains: `/${LEGACY_BUCKET}/` },
    },
    select: {
      item_number: true,
      thumb_url: true,
    },
  });

  let updated = 0;
  for (const product of legacyProducts) {
    const nextThumbUrl = getPublicUrl(
      storageBucket,
      `products/${product.item_number}/thumbs/0.webp`
    );
    if (product.thumb_url === nextThumbUrl) continue;

    if (!isDryRun) {
      await prisma.product.update({
        where: { item_number: product.item_number },
        data: { thumb_url: nextThumbUrl },
      });
    }

    updated += 1;
  }

  return { matched: legacyProducts.length, updated };
};

async function main() {
  const { storageBucket } = requireEnv();

  const { matched: imageMatched, updated: imageUpdated } =
    await rewriteProductImages(storageBucket);
  const { matched: thumbMatched, updated: thumbUpdated } =
    await rewriteProductThumbs(storageBucket);

  const modeLabel = isDryRun ? "dry-run" : "write";
  console.log(
    [
      `mode=${modeLabel}`,
      `legacy_images=${imageMatched}`,
      `updated_images=${imageUpdated}`,
      `legacy_thumbs=${thumbMatched}`,
      `updated_thumbs=${thumbUpdated}`,
    ].join(" ")
  );
}

main()
  .catch((error) => {
    console.error("rewrite legacy urls failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
