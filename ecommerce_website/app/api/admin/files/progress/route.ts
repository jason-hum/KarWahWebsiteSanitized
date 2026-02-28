import { getAuth } from "@/lib/auth/auth";
import { getUploadProgress } from "@/lib/admin/upload-progress";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const uploadId = request.nextUrl.searchParams.get("uploadId");
  if (!uploadId) {
    return NextResponse.json(
      { success: false, message: "uploadId is required" },
      { status: 400 }
    );
  }

  const progress = getUploadProgress(uploadId);
  if (!progress) {
    return NextResponse.json(
      { success: false, message: "Upload progress not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: {
      processed: progress.processed,
      total: progress.total,
      status: progress.status,
      message: progress.message,
    },
  });
}
