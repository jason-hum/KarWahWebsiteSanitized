import { env } from "@/lib/env";
import { getPublicUrl } from "@/lib/supabase.public";
import { uploadToStorage } from "@/lib/admin/storage";

const WECHAT_QR_STORAGE_KEY = "miscellaneous/wechat-qr.png";
const MAX_WECHAT_QR_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

export const uploadWeChatQr = async (file: File): Promise<void> => {
  const mimeType = file.type || "image/png";

  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error("WeChat QR must be a PNG, JPG or WEBP image");
  }

  if (file.size > MAX_WECHAT_QR_SIZE_BYTES) {
    throw new Error("WeChat QR must be smaller than 5 MB");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  await uploadToStorage(
    WECHAT_QR_STORAGE_KEY,
    buffer,
    mimeType,
    "Failed to upload WeChat QR code"
  );
};

export const getWeChatQrPublicUrl = (): string =>
  getPublicUrl(env.STORAGE_BUCKET, WECHAT_QR_STORAGE_KEY);
