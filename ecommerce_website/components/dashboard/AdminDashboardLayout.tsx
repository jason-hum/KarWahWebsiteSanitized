import * as React from "react";
import { getAuth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import DashboardShell from "./DashboardShell";
import { adminNavItems } from "./nav";
import { ShowChart as AnalyticsIcon } from "@mui/icons-material";

interface AdminDashboardLayoutProps {
  children: React.ReactNode;
}

export default async function AdminDashboardLayout({ children }: AdminDashboardLayoutProps) {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    redirect("/");
  }

  const t = await getTranslations("admin");

  return (
    <DashboardShell
      navItems={adminNavItems.map(item => ({
        ...item,
        key: t(`nav.${item.key}` as Parameters<typeof t>[0]),
        badge: item.badge ? t(`nav.badge_${item.badge}` as Parameters<typeof t>[0]) : undefined,
      }))}
      sidebarTitle={t("sidebar.title")}
      headerIcon={<AnalyticsIcon fontSize="small" color="primary" />}
    >
      {children}
    </DashboardShell>
  );
}
