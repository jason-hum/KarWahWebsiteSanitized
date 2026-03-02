import { getAuth } from "@/lib/auth/auth";
import {
  extractPhotosFromZip,
  PhotoUploadSummary,
  savePhotosFromUpload,
} from "@/lib/admin/files";
import {
  handleProductExcelUpload,
  handleCustomerExcelUpload,
  ExcelUploadSummary,
  getLatestProductExcelUrl,
  getLatestCustomerExcelUrl,
} from "@/lib/admin/excel";
import { uploadWeChatQr, getWeChatQrPublicUrl } from "@/lib/admin/wechat";
import {
  createUploadProgressTracker,
  UploadProgressHooks,
} from "@/lib/admin/upload-progress";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_EXCEL_ERRORS_TO_SHOW = 20;

const isFileEntry = (value: FormDataEntryValue): value is File =>
  value instanceof File;

const createHttpError = (message: string, status = 400) => {
  const error = new Error(message) as Error & { status?: number };
  error.status = status;
  return error;
};

const buildExcelOverview = (summary: ExcelUploadSummary) => ({
  name: summary.fileName,
  size: summary.size,
  savedAs: summary.savedAs,
  latestUrl: summary.latestUrl,
  sheetName: summary.sheetName,
  rowCount: summary.rowCount,
  errorCount: summary.errorCount,
});

type UploadError = Error & { status?: number };

export async function GET() {
  try {
    const auth = await getAuth();
    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [productExcelUrl, customerExcelUrl] = await Promise.all([
      getLatestProductExcelUrl(),
      getLatestCustomerExcelUrl(),
    ]);

    return NextResponse.json({
      productExcelUrl,
      customerExcelUrl,
    });
  } catch (error) {
    console.error("File fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch latest uploads" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const uploadId = request.headers.get("x-upload-id") ?? undefined;
  const tracker = createUploadProgressTracker(uploadId);
  let operationSucceeded = false;
  try {
    const auth = await getAuth();
    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const productExcelEntry = formData.get("excel");
    const customerExcelEntry = formData.get("customerExcel");
    const zipEntry = formData.get("zip");
    const wechatQrEntry = formData.get("wechatQr");
    const photoFiles = formData.getAll("photos").filter(isFileEntry);
    const progressHooks: UploadProgressHooks | undefined = tracker
      ? {
          onPrepared: ({ validCount }) => tracker.addUnits(validCount),
          onAdjusted: (delta) => tracker.adjustUnits(delta),
          onProgress: (units) => tracker.increment(units),
        }
      : undefined;

    if (
      !productExcelEntry &&
      !customerExcelEntry &&
      !zipEntry &&
      photoFiles.length === 0 &&
      !wechatQrEntry
    ) {
      throw createHttpError("No files provided for upload", 400);
    }

    let productExcelSummary: ExcelUploadSummary | null = null;
    let customerExcelSummary: ExcelUploadSummary | null = null;
    let photoSummary: PhotoUploadSummary = { processed: 0, invalidFiles: [], missingProducts: [], createdCount: 0, replacedCount: 0 };
    let zipSummary: PhotoUploadSummary | null = null;
    const messageParts: string[] = [];

    if (productExcelEntry && isFileEntry(productExcelEntry)) {
      productExcelSummary = await handleProductExcelUpload(
        productExcelEntry,
        progressHooks
      );
      messageParts.push(
        `Imported ${productExcelSummary.imported} product${productExcelSummary.imported === 1 ? "" : "s"} (${productExcelSummary.rowCount} rows)`
      );
    }

    if (customerExcelEntry && isFileEntry(customerExcelEntry)) {
      customerExcelSummary = await handleCustomerExcelUpload(
        customerExcelEntry,
        progressHooks
      );
      messageParts.push(
        `Imported ${customerExcelSummary.imported} customer${customerExcelSummary.imported === 1 ? "" : "s"} (${customerExcelSummary.rowCount} rows)`
      );
    }

    if (photoFiles.length) {
      photoSummary = await savePhotosFromUpload(photoFiles, progressHooks);
      if (photoSummary.processed) {
        messageParts.push(
          `Saved ${photoSummary.processed} photo${photoSummary.processed === 1 ? "" : "s"}`
        );
      }
    }

    if (zipEntry && isFileEntry(zipEntry)) {
      zipSummary = await extractPhotosFromZip(zipEntry, progressHooks);
      if (zipSummary.processed) {
        messageParts.push(
          `Extracted ${zipSummary.processed} image${zipSummary.processed === 1 ? "" : "s"} from ${zipEntry.name}`
        );
      }
    }

    if (wechatQrEntry && isFileEntry(wechatQrEntry)) {
      await uploadWeChatQr(wechatQrEntry);
      messageParts.push("Updated WeChat QR code");
    }

    if (!messageParts.length) {
      messageParts.push("Files uploaded");
    }

    const invalidFiles = [
      ...photoSummary.invalidFiles,
      ...(zipSummary?.invalidFiles ?? []),
    ];
    const totalPhotos = photoSummary.processed + (zipSummary?.processed ?? 0);
    const productExcelErrors = productExcelSummary?.errors ?? [];
    const customerExcelErrors = customerExcelSummary?.errors ?? [];
    const allExcelErrors = [...productExcelErrors, ...customerExcelErrors];
    const excelErrorsToShow = allExcelErrors.slice(0, MAX_EXCEL_ERRORS_TO_SHOW);
    const excelErrorsTruncated = allExcelErrors.length > MAX_EXCEL_ERRORS_TO_SHOW;

    const details: {
      productExcel?: ReturnType<typeof buildExcelOverview>;
      customerExcel?: ReturnType<typeof buildExcelOverview>;
      photosCount: number;
      zip?: { name: string; size: number } | null;
      wechatQr?: { name: string; size: number; url: string };
      invalidFiles?: string[];
      excelErrors?: string[];
      excelErrorsTruncated?: boolean;
    } = {
      photosCount: totalPhotos,
    };

    if (productExcelSummary) {
      details.productExcel = buildExcelOverview(productExcelSummary);
    }

    if (customerExcelSummary) {
      details.customerExcel = buildExcelOverview(customerExcelSummary);
    }

    if (zipEntry && isFileEntry(zipEntry)) {
      details.zip = { name: zipEntry.name, size: zipEntry.size };
    }

    if (wechatQrEntry && isFileEntry(wechatQrEntry)) {
      details.wechatQr = {
        name: wechatQrEntry.name,
        size: wechatQrEntry.size,
        url: getWeChatQrPublicUrl(),
      };
    }

    if (invalidFiles.length) {
      details.invalidFiles = invalidFiles;
    }

    if (excelErrorsToShow.length) {
      details.excelErrors = excelErrorsToShow;
    }

    if (excelErrorsTruncated) {
      details.excelErrorsTruncated = true;
    }

    const noteParts: string[] = [];
    if (invalidFiles.length) {
      noteParts.push(
        `${invalidFiles.length} file${invalidFiles.length === 1 ? "" : "s"} skipped (invalid files)`
      );
    }
    if (allExcelErrors.length) {
      noteParts.push(
        `${allExcelErrors.length} Excel warning${allExcelErrors.length === 1 ? "" : "s"}`
      );
    }

    operationSucceeded = true;
    return NextResponse.json({
      success: true,
      message: messageParts.join(" • "),
      details,
      note: noteParts.length ? noteParts.join(" • ") : undefined,
    });
  } catch (error) {
    console.error("File upload error:", error);
    const status =
      error instanceof Error && typeof (error as UploadError).status === "number"
        ? (error as UploadError).status
        : 500;
    const message =
      error instanceof Error ? error.message : "Internal server error";
    tracker?.fail(message);
    return NextResponse.json({ success: false, message }, { status });
  } finally {
    if (operationSucceeded) {
      tracker?.complete();
    }
  }
}
