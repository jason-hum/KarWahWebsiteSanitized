import { getAuth } from "@/lib/auth/auth";
import {
  extractPhotosFromZip,
  PhotoUploadSummary,
  savePhotosFromUpload,
} from "@/lib/admin/files";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const isFileEntry = (value: FormDataEntryValue): value is File =>
  value instanceof File;

const createHttpError = (message: string, status = 400) => {
  const error = new Error(message) as Error & { status?: number };
  error.status = status;
  return error;
};

type UploadError = Error & { status?: number };

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuth();
    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const photoFiles = formData.getAll("photos").filter(isFileEntry);
    const zipEntry = formData.get("zip");

    if (!photoFiles.length && !(zipEntry && isFileEntry(zipEntry))) {
      throw createHttpError("Upload at least one photo or zip archive", 400);
    }

    const photoSummary: PhotoUploadSummary = photoFiles.length
      ? await savePhotosFromUpload(photoFiles)
      : { processed: 0, invalidFiles: [], missingProducts: [], createdCount: 0, replacedCount: 0 };
    const zipSummary = zipEntry && isFileEntry(zipEntry)
      ? await extractPhotosFromZip(zipEntry)
      : null;

    const totalPhotos = photoSummary.processed + (zipSummary?.processed ?? 0);
    const totalCreated = photoSummary.createdCount + (zipSummary?.createdCount ?? 0);
    const totalReplaced = photoSummary.replacedCount + (zipSummary?.replacedCount ?? 0);
    const invalidFiles = [
      ...photoSummary.invalidFiles,
      ...(zipSummary?.invalidFiles ?? []),
    ];
    const missingProducts = [
      ...photoSummary.missingProducts,
      ...(zipSummary?.missingProducts ?? []),
    ];

    const messageParts: string[] = [];
    if (photoSummary.processed) {
      messageParts.push(
        `Uploaded ${photoSummary.processed} photo${photoSummary.processed === 1 ? "" : "s"} to storage`
      );
    }
    if (zipSummary?.processed && zipEntry && isFileEntry(zipEntry)) {
      messageParts.push(
        `Extracted ${zipSummary.processed} image${zipSummary.processed === 1 ? "" : "s"} from ${zipEntry.name}`
      );
    }
    if (!messageParts.length) {
      messageParts.push("Photos uploaded to storage");
    }

    const details: {
      photosCount: number;
      createdCount: number;
      replacedCount: number;
      zip?: { name: string; size: number } | null;
      invalidFiles?: string[];
      missingProducts?: string[];
    } = {
      photosCount: totalPhotos,
      createdCount: totalCreated,
      replacedCount: totalReplaced,
    };

    if (zipEntry && isFileEntry(zipEntry)) {
      details.zip = { name: zipEntry.name, size: zipEntry.size };
    }

    if (invalidFiles.length) {
      details.invalidFiles = invalidFiles;
    }

    if (missingProducts.length) {
      details.missingProducts = missingProducts;
    }

    const noteParts: string[] = [];
    if (totalCreated > 0) {
      noteParts.push(`${totalCreated} new image${totalCreated === 1 ? "" : "s"} created`);
    }
    if (totalReplaced > 0) {
      noteParts.push(`${totalReplaced} image${totalReplaced === 1 ? "" : "s"} replaced`);
    }
    if (invalidFiles.length) {
      noteParts.push(
        `${invalidFiles.length} file${invalidFiles.length === 1 ? "" : "s"} skipped (invalid files)`
      );
    }
    if (missingProducts.length) {
      noteParts.push(
        `${missingProducts.length} product${missingProducts.length === 1 ? "" : "s"} not found in database`
      );
    }

    return NextResponse.json({
      success: true,
      message: messageParts.join(" • "),
      details,
      note: noteParts.length ? noteParts.join(" • ") : undefined,
    });
  } catch (error) {
    console.error("Image upload error:", error);
    const status =
      error instanceof Error && typeof (error as UploadError).status === "number"
        ? (error as UploadError).status
        : 500;
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, message }, { status });
  }
}
