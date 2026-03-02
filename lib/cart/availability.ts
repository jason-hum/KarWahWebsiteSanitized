import type { useTranslations } from "next-intl";

export type CartAvailabilitySource = {
  availableQty?: number | null;
  isAvailable?: boolean;
  qty?: number;
};

export type CartAvailabilitySummary = {
  hasUnavailable: boolean;
  hasLimited: boolean;
};

export function isItemUnavailable(item: CartAvailabilitySource) {
  return item.isAvailable === false;
}

export function isItemLimited(item: CartAvailabilitySource) {
  if (typeof item.availableQty !== "number" || typeof item.qty !== "number") {
    return false;
  }
  return item.availableQty > 0 && item.availableQty < item.qty;
}

export function getAvailabilitySummary(items: CartAvailabilitySource[]): CartAvailabilitySummary {
  let hasUnavailable = false;
  let hasLimited = false;

  for (const item of items) {
    if (isItemUnavailable(item)) {
      hasUnavailable = true;
      continue;
    }
    if (isItemLimited(item)) {
      hasLimited = true;
    }
  }

  return { hasUnavailable, hasLimited };
}

export function getItemAvailabilityLabel(
  item: CartAvailabilitySource,
  t: ReturnType<typeof useTranslations>
): string | null {
  if (isItemUnavailable(item)) {
    return t("availability.itemUnavailable");
  }
  if (isItemLimited(item)) {
    return t("availability.itemLimited", { count: item.availableQty ?? 0 });
  }
  return null;
}
