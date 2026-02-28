import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { promoToDTO } from "@/lib/dto";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import PromotionsPageClient from "./PromotionsPageClient";

export default async function PromotionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ error?: string | string[] }>;
}) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    redirect("/");
  }

  const p = await params;
  const locale = p.locale;
  const tErrors = await getTranslations({ locale, namespace: "errors" });
  const sp = await searchParams;
  const rawError = sp?.error;
  const errorKey = Array.isArray(rawError) ? rawError[0] : rawError;
  const allowedErrorKeys = new Set([
    "general",
    "unauthorized",
    "promo.confirmation_required",
    "promo.fixed_price_requires_products",
    "promo.fixed_price_missing",
    "promo.duplicate_code",
    "promo.duplicate_entry",
    "promo.invalid_product",
    "promo.not_found",
    "promo.invalid_data",
    "promo.code_required",
    "promo.code_too_short",
    "promo.value_required",
    "promo.percent_too_high",
  ]);
  const errorMessage = errorKey
    ? tErrors(allowedErrorKeys.has(errorKey) ? errorKey : "general")
    : null;
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const promos = ((await (prisma as any).promo.findMany({
    orderBy: { createdAt: "desc" },
    include: { products: true },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  })) as any[]).map(promoToDTO);

  return (
    <PromotionsPageClient
      initialPromos={promos}
      locale={locale}
      errorMessage={errorMessage}
    />
  );
}
