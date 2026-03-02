"use server";

import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { invalidatePromotionsCache } from "@/lib/promotions";
import { redirect } from "next/navigation";

type PromoType = "PERCENT_OFF" | "FIXED_OFF" | "FIXED_PRICE";

type ProductEntry = {
  productId: string;
  fixedPriceCents: number | null;
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const prismaAny = prisma as any;

function parseIntOrNull(value: FormDataEntryValue | null) {
  if (!value) return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function parseDate(value: FormDataEntryValue | null) {
  if (!value) return null;
  const s = String(value);
  return s ? new Date(s) : null;
}

function getPagePath(formData: FormData) {
  const locale = (formData.get("locale") ?? "en").toString();
  return `/${locale}/dashboard/promotions`;
}

function buildPageUrl(formData: FormData, params?: Record<string, string>) {
  const base = getPagePath(formData);
  if (!params) return base;
  const search = new URLSearchParams(params).toString();
  return search ? `${base}?${search}` : base;
}

function isNextRedirectError(error: unknown) {
  if (!error || typeof error !== "object") return false;
  return (
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string" &&
    (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}

function normalizeErrorKey(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  
  // Custom error messages
  if (message.startsWith("promo.")) return message;
  if (message === "confirmation required") return "promo.confirmation_required";
  if (message === "unauthorized") return "unauthorized";
  
  // Prisma database errors
  if (message.includes("Unique constraint failed") || message.includes("unique constraint")) {
    if (message.includes("code")) return "promo.duplicate_code";
    return "promo.duplicate_entry";
  }
  
  if (message.includes("Foreign key constraint") || message.includes("foreign key")) {
    return "promo.invalid_product";
  }
  
  if (message.includes("Record to update not found")) {
    return "promo.not_found";
  }
  
  if (message.includes("Record to delete does not exist")) {
    return "promo.not_found";
  }
  
  // Validation errors
  if (message.includes("Invalid") || message.includes("invalid")) {
    return "promo.invalid_data";
  }
  
  console.error("Unhandled promotion error:", error);
  return "general";
}

function parseMoneyToCents(value: string) {
  const raw = value.trim();
  if (!raw) return null;
  const normalized = raw.replace(/[$\s]/g, "");
  if (!normalized) return null;
  const amount = Number(normalized);
  if (Number.isNaN(amount)) return null;
  const cents = normalized.includes(".") ? Math.round(amount * 100) : Math.round(amount);
  return cents >= 0 ? cents : null;
}

function parseProductEntries(formData: FormData) {
  const raw = (formData.get("productIds") ?? "").toString();
  return raw
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry): ProductEntry => {
      const separatorIndex = entry.search(/[:=]/);
      if (separatorIndex === -1) {
        return { productId: entry, fixedPriceCents: null };
      }
      const productId = entry.slice(0, separatorIndex).trim();
      const priceRaw = entry.slice(separatorIndex + 1).trim();
      return { productId, fixedPriceCents: parseMoneyToCents(priceRaw) };
    })
    .filter((entry) => entry.productId.length > 0);
}

function normalizeProductEntries(type: PromoType, entries: ProductEntry[]) {
  if (type !== "FIXED_PRICE") {
    return entries.map((entry) => ({ productId: entry.productId, fixedPriceCents: null }));
  }

  if (!entries.length) {
    throw new Error("promo.fixed_price_requires_products");
  }

  const missingPrice = entries.find((entry) => entry.fixedPriceCents === null);
  if (missingPrice) {
    throw new Error("promo.fixed_price_missing");
  }

  return entries.map((entry) => ({
    productId: entry.productId,
    fixedPriceCents: entry.fixedPriceCents,
  }));
}

export async function createPromo(formData: FormData) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    redirect(buildPageUrl(formData, { error: "unauthorized" }));
  }

  try {
    const code = String(formData.get("code") ?? "").trim();
    const type = (formData.get("type") as PromoType) ?? "PERCENT_OFF";
    const value = Number(formData.get("value") ?? 0);
    const productEntries = normalizeProductEntries(type, parseProductEntries(formData));
    const notes = String(formData.get("notes") ?? "").trim() || null;

    // Validation
    if (!code) {
      throw new Error("promo.code_required");
    }
    if (code.length < 3) {
      throw new Error("promo.code_too_short");
    }
    if (type !== "FIXED_PRICE" && (!value || value <= 0)) {
      throw new Error("promo.value_required");
    }
    if (type === "PERCENT_OFF" && value > 100) {
      throw new Error("promo.percent_too_high");
    }

    await prismaAny.promo.create({
      data: {
        code,
        type,
        value: type === "FIXED_PRICE" ? 0 : value,
        notes,
        products: {
          create: productEntries.map((entry) => ({
            productId: entry.productId,
            fixedPriceCents: entry.fixedPriceCents ?? undefined,
          })),
        },
        startsAt: parseDate(formData.get("startsAt")) ?? undefined,
        endsAt: parseDate(formData.get("endsAt")) ?? undefined,
        minSubtotalCents: parseIntOrNull(formData.get("minSubtotalCents")) ?? undefined,
        maxDiscountCents: parseIntOrNull(formData.get("maxDiscountCents")) ?? undefined,
        allowedCustomerId: String(formData.get("allowedCustomerId") ?? "") || undefined,
        allowedPriceGroupCode: String(formData.get("allowedPriceGroupCode") ?? "") || undefined,
        firstOrderOnly: formData.get("firstOrderOnly") === "on",
        maxRedemptions: parseIntOrNull(formData.get("maxRedemptions")) ?? undefined,
        maxRedemptionsPerCustomer: parseIntOrNull(formData.get("maxRedemptionsPerCustomer")) ?? undefined,
        isActive: formData.get("isActive") === "on",
      },
    });

    const pagePath = getPagePath(formData);
    revalidatePath(pagePath);
    invalidatePromotionsCache();
    redirect(pagePath);
  } catch (error) {
    if (isNextRedirectError(error)) {
      throw error;
    }
    console.error("Create promo failed:", error);
    redirect(buildPageUrl(formData, { error: normalizeErrorKey(error) }));
  }
}

export async function updatePromo(formData: FormData) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    redirect(buildPageUrl(formData, { error: "unauthorized" }));
  }

  try {
    const id = String(formData.get("id"));
    const type = (formData.get("type") as PromoType) ?? "PERCENT_OFF";
    const value = Number(formData.get("value") ?? 0);
    const productEntries = normalizeProductEntries(type, parseProductEntries(formData));
    const notes = String(formData.get("notes") ?? "").trim() || null;

    await prismaAny.$transaction([
      prismaAny.promo.update({
        where: { id },
        data: {
          type,
          value: type === "FIXED_PRICE" ? 0 : value,
          notes,
          startsAt: parseDate(formData.get("startsAt")),
          endsAt: parseDate(formData.get("endsAt")),
          minSubtotalCents: parseIntOrNull(formData.get("minSubtotalCents")),
          maxDiscountCents: parseIntOrNull(formData.get("maxDiscountCents")),
          allowedCustomerId: String(formData.get("allowedCustomerId") ?? "") || null,
          allowedPriceGroupCode: String(formData.get("allowedPriceGroupCode") ?? "") || null,
          firstOrderOnly: formData.get("firstOrderOnly") === "on",
          maxRedemptions: parseIntOrNull(formData.get("maxRedemptions")),
          maxRedemptionsPerCustomer: parseIntOrNull(formData.get("maxRedemptionsPerCustomer")),
          isActive: formData.get("isActive") === "on",
        },
      }),
      prismaAny.promoProduct.deleteMany({ where: { promoId: id } }),
      prismaAny.promoProduct.createMany({
        data: productEntries.map((entry) => ({
          promoId: id,
          productId: entry.productId,
          fixedPriceCents: entry.fixedPriceCents ?? null,
        })),
      }),
    ]);

    const pagePath = getPagePath(formData);
    revalidatePath(pagePath);
    invalidatePromotionsCache();
    redirect(pagePath);
  } catch (error) {
    if (isNextRedirectError(error)) {
      throw error;
    }
    console.error("Update promo failed:", error);
    redirect(buildPageUrl(formData, { error: normalizeErrorKey(error) }));
  }
}

export async function terminatePromo(formData: FormData) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    redirect(buildPageUrl(formData, { error: "unauthorized" }));
  }

  try {
    const id = String(formData.get("id"));
    await prismaAny.promo.update({
      where: { id },
      data: { isActive: false, endsAt: new Date() },
    });

    const pagePath = getPagePath(formData);
    revalidatePath(pagePath);
    invalidatePromotionsCache();
    redirect(pagePath);
  } catch (error) {
    if (isNextRedirectError(error)) {
      throw error;
    }
    console.error("Terminate promo failed:", error);
    redirect(buildPageUrl(formData, { error: normalizeErrorKey(error) }));
  }
}

export async function deletePromo(formData: FormData) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    redirect(buildPageUrl(formData, { error: "unauthorized" }));
  }

  try {
    const id = String(formData.get("id"));
    const confirm = (formData.get("confirm") ?? "").toString().trim();
    if (!confirm) {
      throw new Error("confirmation required");
    }

    await prismaAny.promo.delete({
      where: { id },
    });

    const pagePath = getPagePath(formData);
    revalidatePath(pagePath);
    invalidatePromotionsCache();
    redirect(pagePath);
  } catch (error) {
    if (isNextRedirectError(error)) {
      throw error;
    }
    console.error("Delete promo failed:", error);
    redirect(buildPageUrl(formData, { error: normalizeErrorKey(error) }));
  }
}
