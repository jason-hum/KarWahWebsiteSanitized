import * as React from "react";
import ClientAreaLayout from "@/components/layout/ClientAreaLayout";

interface ClientLayoutProps {
  children: React.ReactNode;
}

export default async function ClientLayout({ children }: ClientLayoutProps) {
  return <ClientAreaLayout>{children}</ClientAreaLayout>;
}
