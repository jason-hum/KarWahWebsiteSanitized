import * as React from "react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { clientNavItems } from "@/components/dashboard/nav";
import FloatingCartButton from "@/components/layout/FloatingCartButton";
import { getAuth, type AuthUser } from "@/lib/auth/auth";
import { getActiveCartSummary } from "@/lib/cart/getActiveCartSummary";
import { getTranslations } from "next-intl/server";

interface ClientAreaLayoutProps {
  children: React.ReactNode;
  user?: AuthUser | null;
}

export default async function ClientAreaLayout({ children, user }: ClientAreaLayoutProps) {
  const auth = user ?? (await getAuth());
  const isBuyer = auth?.role === "BUYER";
  const t = await getTranslations("common");

  const initialCartCount =
    auth && isBuyer && auth.customerId
      ? (await getActiveCartSummary({ userId: auth.id, customerId: auth.customerId })).lineItemCount
      : 0;

  return (
    <>
      <DashboardShell
        navItems={clientNavItems.map((item) => ({
          ...item,
          key: t(item.key as Parameters<typeof t>[0]),
        }))}
        sidebarTitle={t("client_area")}
      >
        {children}
      </DashboardShell>
      <FloatingCartButton isBuyer={isBuyer} initialCartCount={initialCartCount} alwaysShow />
    </>
  );
}
