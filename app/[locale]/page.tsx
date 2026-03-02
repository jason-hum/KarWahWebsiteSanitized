import HomePage from "./home/HomePage";
import { getAuth } from "@/lib/auth/auth";
import { getActiveCartSummary } from "@/lib/cart/getActiveCartSummary";
import { getTrustChipConfig } from "@/lib/i18n-overrides.server";
import { getBrands, getCategoriesForHomepage, getBlogs } from "@/lib/homepage-data.server";
import { getLocale } from "next-intl/server";

// Enable ISR with 5-minute revalidation for better TTFB
export const revalidate = 300;

export default async function Page() {
  const locale = await getLocale();
  
  // Parallel server-side data fetching
  const [user, brands, categories, blogs, trustChipConfig] = await Promise.all([
    getAuth(),
    getBrands(),
    getCategoriesForHomepage(),
    getBlogs({ limit: 4, locale }),
    getTrustChipConfig(),
  ]);

  const isBuyer = user?.role === "BUYER";
  const isAuthenticated = !!user;
  
  // Only calculate cart for authenticated buyers
  const initialCartCount =
    user && isBuyer && user.customerId
      ? (await getActiveCartSummary({ userId: user.id, customerId: user.customerId })).lineItemCount
      : 0;

  return (
    <HomePage 
      isBuyer={isBuyer}
      isAuthenticated={isAuthenticated}
      initialCartCount={initialCartCount}
      brands={brands}
      categories={categories}
      blogs={blogs}
      trustChipConfig={trustChipConfig}
    />
  );
}

