import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth/auth";
import AccountPageClient from "@/components/account/AccountPageClient";

export default async function AdminAccountPage() {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    redirect("/");
  }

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
    redirect("/");
  }

  return <AccountPageClient user={user} />;
}

