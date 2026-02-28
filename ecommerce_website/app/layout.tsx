import "./globals.css";
import "../styles/motion.css";
import Providers from "./providers";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { headers } from "next/headers";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";

export const metadata = {
  title: 'Montreal Asian Food Wholesaler | Chinese Restaurant Supply & Bulk Ingredients',
  description: 'Kar Wah Trading',
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-512x512.png", sizes: "512x512", type: "image/png" },
      { url: "/favicon-192x192.png", sizes: "192x192", type: "image/png" },
    ],
  },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const headerList = await headers();
  const rawLocale = headerList.get("x-current-locale") ?? headerList.get("x-locale");
  const normalized = rawLocale?.toLowerCase();
  let locale = DEFAULT_LOCALE;

  if (normalized && isLocale(normalized)) {
    locale = normalized;
  } else {
    const path = headerList.get("x-current-path");
    const segment = path?.split("/")[1]?.toLowerCase();
    if (segment && isLocale(segment)) {
      locale = segment;
    }
  }

  return (
    <html lang={locale}>
      <body>
        <Providers>{children}</Providers>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
