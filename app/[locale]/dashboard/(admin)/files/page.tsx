// app/[locale]/dashboard/(admin)/files/page.tsx
import { Suspense } from "react";
import FilesClient from "./FilesClient";
import { getAuth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

export default async function FilesPage() {
  // Check admin authentication
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    redirect("/");
  }

  const t = await getTranslations("common");

  return (
    <Suspense fallback={<div>{t("loading")}</div>}>
      <FilesClient />
    </Suspense>
  );
}
