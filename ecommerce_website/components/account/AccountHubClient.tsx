"use client";

import { usePathname, useRouter } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import AccountHub from "@/components/account/AccountHub";
import { type Locale } from "@/i18n/config";

type AccountHubClientProps = {
  isLoggedIn: boolean;
  userName?: string;
  userRole?: string | null;
};

export default function AccountHubClient({
  isLoggedIn,
  userName,
}: AccountHubClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const locale = useLocale() as Locale;

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) {
        router.push("/");
        router.refresh();
      }
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const handleLocaleChange = (newLocale: string) => {
    const path = pathname ?? "/account";
    const query = searchParams.toString();
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const target = query ? `${path}?${query}` : path;
    router.push(`${target}${hash}`, { locale: newLocale as Locale });
  };

  return (
    <AccountHub
      isLoggedIn={isLoggedIn}
      userName={userName}
      onLogout={handleLogout}
      currentLocale={locale}
      onLocaleChange={handleLocaleChange}
    />
  );
}
