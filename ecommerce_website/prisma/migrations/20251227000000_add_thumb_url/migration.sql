-- Add thumbnail URL for pre-generated webp thumbs
ALTER TABLE "Product"
ADD COLUMN "thumb_url" TEXT NOT NULL DEFAULT '/thumbs/no_image_found.webp';

