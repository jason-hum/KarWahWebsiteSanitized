import {NextIntlClientProvider, hasLocale} from 'next-intl';
import {notFound} from 'next/navigation';
import {routing} from '@/i18n/routing';
import Topbar from '@/components/navigation/topbar/Topbar';
import Footer from '@/components/layout/Footer';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import {setRequestLocale} from 'next-intl/server';
import { headers } from "next/headers"; 
import ScrollTop from '@/components/layout/ScrollTop';
import { getAuth } from '@/lib/auth/auth';
import { getActiveCartSummary } from '@/lib/cart/getActiveCartSummary';
import { Box } from '@mui/material';
import { SiteAssetProvider } from "@/components/site-assets/SiteAssetProvider";
import { getSiteAssetConfig } from "@/lib/site-assets.server";

type Props = {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
};
 
export default async function LocaleLayout({children, params}: Props) {
  // Ensure that the incoming `locale` is valid
  const {locale} = await params;
  const headerList = await headers();
  const pathname = headerList.get("x-current-path");
  const noChrome = pathname?.includes('dashboard'); // used for turning on and off the header and footer in the dashboard
  const user = await getAuth();
  const siteAssets = await getSiteAssetConfig();

  setRequestLocale(locale);
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const initialCartCount =
    user && user.role === "BUYER" && user.customerId
      ? (await getActiveCartSummary({ userId: user.id, customerId: user.customerId })).lineItemCount
      : 0;

  // Note: messages are loaded via i18n/request.ts which merges DB overrides
  // Don't manually load messages here - let next-intl handle it

  return (
    <NextIntlClientProvider locale={locale}>
      <SiteAssetProvider initialLogoVariant={siteAssets.logoVariant}>
        <Topbar 
          userName={user?.name}
          userRole={user?.role}
          initialCartCount={initialCartCount}
        />
        <main style={{ minHeight: `calc(100vh - 232px)`, paddingBottom: '64px' /* 64px for mobile bottom nav */ }}>{children}</main>
        <ScrollTop />
        <Box sx={{ display: { xs: 'none', md: 'block' } }}>
          {!noChrome && <Footer />}
        </Box>
        <MobileBottomNav />
      </SiteAssetProvider>
    </NextIntlClientProvider>
  );
}
