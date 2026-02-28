import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import path from "node:path";
import { getAuth } from "@/lib/auth/auth";
import { supabaseAdmin } from "@/lib/supabase.admin.server";
import { getPublicUrl } from "@/lib/supabase.public";
import { env } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

const isFileEntry = (value: FormDataEntryValue): value is File =>
  value instanceof File;

export async function POST(request: NextRequest) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const fileEntry = formData.get("file");
  if (!fileEntry || !isFileEntry(fileEntry)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (!fileEntry.type.startsWith("image/")) {
    return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
  }

  if (fileEntry.size > MAX_IMAGE_SIZE_BYTES) {
    return NextResponse.json({ error: "File too large" }, { status: 400 });
  }

  const ext = path.extname(fileEntry.name || "").toLowerCase() || ".jpg";
  const safeName = fileEntry.name?.replace(/[^a-zA-Z0-9._-]/g, "_") || `image${ext}`;
  const key = `blogs/${crypto.randomUUID()}/${safeName}`;
  const buffer = Buffer.from(await fileEntry.arrayBuffer());

  const { error } = await supabaseAdmin.storage
    .from(env.STORAGE_BUCKET)
    .upload(key, buffer, { contentType: fileEntry.type, upsert: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const publicUrl = getPublicUrl(env.STORAGE_BUCKET, key);
  return NextResponse.json({ key, publicUrl }, { status: 200 });
}
