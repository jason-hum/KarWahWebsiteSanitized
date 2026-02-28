import * as React from "react";
import ClientAreaLayout from "@/components/layout/ClientAreaLayout";
import { getAuth } from "@/lib/auth/auth";

interface AccountLayoutProps {
  children: React.ReactNode;
}

export default async function AccountLayout({ children }: AccountLayoutProps) {
  const user = await getAuth();

  if (user?.role === "BUYER") {
    return <ClientAreaLayout user={user}>{children}</ClientAreaLayout>;
  }

  return <>{children}</>;
}
