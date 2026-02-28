import { getAuth } from "@/lib/auth/auth";
import { handleExcelUpload, ExcelUploadSummary } from "@/lib/admin/excel";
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

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuth();
    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const excelEntry = formData.get("excel");
    if (!excelEntry || !isFileEntry(excelEntry)) {
      throw createHttpError("Missing excel file", 400);
    }

    const summary = await handleExcelUpload(excelEntry);
    const excelErrors = summary.errors;
    const excelErrorsToShow = excelErrors.slice(0, MAX_EXCEL_ERRORS_TO_SHOW);
    const excelErrorsTruncated = excelErrors.length > MAX_EXCEL_ERRORS_TO_SHOW;

    const details: {
      excel: ReturnType<typeof buildExcelOverview>;
      photosCount: number;
      excelErrors?: string[];
      excelErrorsTruncated?: boolean;
    } = {
      excel: buildExcelOverview(summary),
      photosCount: 0,
    };

    if (excelErrorsToShow.length) {
      details.excelErrors = excelErrorsToShow;
    }

    if (excelErrorsTruncated) {
      details.excelErrorsTruncated = true;
    }

    const noteParts: string[] = [];
    if (excelErrors.length) {
      noteParts.push(
        `${excelErrors.length} Excel warning${excelErrors.length === 1 ? "" : "s"}`
      );
    }

    return NextResponse.json({
      success: true,
      message: `Imported ${summary.imported} product${summary.imported === 1 ? "" : "s"} from ${summary.sheetName}`,
      details,
      note: noteParts.length ? noteParts.join(" • ") : undefined,
    });
  } catch (error) {
    console.error("Excel upload error:", error);
    const status =
      error instanceof Error && typeof (error as UploadError).status === "number"
        ? (error as UploadError).status
        : 500;
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ success: false, message }, { status });
  }
}
