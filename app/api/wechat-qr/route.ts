import { NextResponse } from "next/server";
import { getWeChatQrPublicUrl } from "@/lib/admin/wechat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const url = getWeChatQrPublicUrl();
    return NextResponse.json({ url });
  } catch (error) {
    console.error("WeChat QR fetch error:", error);
    return NextResponse.json({ url: null }, { status: 500 });
  }
}
