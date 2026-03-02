import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import AccountPageClient from "@/components/account/AccountPageClient";

export default async function AccountDetailsPage() {
  const auth = await getAuth();

  if (!auth || auth.role !== "BUYER") {
    redirect("/account");
  }

  // Fetch full user details with customer info
  const user = await prisma.user.findUnique({
    where: { id: auth.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      customerId: true,
      createdAt: true,
      customer: {
        select: {
          id: true,
          name: true,
          address: true,
          kw_customer_id: true,
          priceGroupCode: true,
          creditLimitCents: true,
          netDays: true,
        },
      },
    },
  });

  if (!user) {
    redirect("/account");
  }

  return <AccountPageClient user={user} />;
}
