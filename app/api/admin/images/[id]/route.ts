import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase.admin.server";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const auth = await getAuth();
    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const image = await prisma.productImage.findUnique({
      where: { id: id },
    });

    if (!image) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    // Delete from storage (ignore errors - file might already be gone)
    const thumbStorageKey = `products/${image.productId}/thumbs/${image.sortOrder}.webp`;
    const { error: deleteError } = await supabaseAdmin.storage
      .from(image.storageBucket)
      .remove([image.storageKey, thumbStorageKey]);

    if (deleteError) {
      console.error("Storage delete error:", deleteError);
      // Continue anyway - remove from DB
    }

    // Delete from database
    await prisma.productImage.delete({
      where: { id: id },
    });

    return NextResponse.json({ 
      success: true,
      message: "Image deleted successfully",
    });
  } catch (error) {
    console.error("Delete image error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
