import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";

export async function getErrorMessages() {
  const headerList = await headers();
  const rawLocale =
    headerList.get("x-locale") ??
    headerList.get("x-current-locale") ??
    headerList.get("accept-language");
  const locale = rawLocale?.split(",")[0]?.split("-")[0] ?? "en";
  return getTranslations({ locale, namespace: "errors" });
}

