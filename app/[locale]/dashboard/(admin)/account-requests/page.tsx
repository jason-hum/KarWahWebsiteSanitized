// app/(admin)/account-requests/page.tsx
import { Suspense } from "react";
import AccountRequestsClient from "./AccountRequestsClient";
import { getAuth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";

export default async function AccountRequestsPage() {
  // server-side fetch (can safely use prisma)
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    redirect("/");
  }

  const acctRequestsRaw = await prisma.accountRequest.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" },
  });

  // make it json-safe
  const acctRequests = acctRequestsRaw.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    processedAt: r.processedAt ? r.processedAt.toISOString() : null,
  }));

  const tAdmin = await getTranslations("admin.accountRequests");
  const customersRaw = await prisma.customer.findMany({
    select: { id: true, name: true },
    orderBy: { createdAt: "desc" },
  });
  const customers = customersRaw.map((c) => ({
    id: c.id,
    name: c.name ?? tAdmin("unnamed_customer"),
  }));

  const t = await getTranslations("common");

  return (
    <Suspense fallback={<div>{t("loading")}</div>}>
      <AccountRequestsClient initialRequests={acctRequests} customers={customers} />
    </Suspense>
  );
}