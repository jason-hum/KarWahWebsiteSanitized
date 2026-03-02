import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/auth";
import { getActiveCartSummary } from "@/lib/cart/getActiveCartSummary";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";

async function getErrorMessages() {
  const headerList = await headers();
  const raw =
    headerList.get("x-locale") ??
    headerList.get("x-current-locale") ??
    headerList.get("accept-language");

  const locale = raw?.split(",")[0]?.split("-")[0] || "en";
  return getTranslations({ locale, namespace: "errors" });
}

export async function GET() {
  const auth = await getAuth();
  const tErrors = await getErrorMessages();
  if (!auth || auth.role !== "BUYER") {
    return NextResponse.json({ error: tErrors("unauthorized") }, { status: 401 });
  }

  if (!auth.customerId) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }
  const customerId = auth.customerId;

  const summary = await getActiveCartSummary({
    userId: auth.id,
    customerId,
  });

  return NextResponse.json(summary);
}
