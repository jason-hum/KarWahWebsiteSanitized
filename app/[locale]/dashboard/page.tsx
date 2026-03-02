import { Typography } from "@mui/material";
import { redirect } from "next/navigation";
import AdminDashboardLayout from "@/components/dashboard/AdminDashboardLayout";
import AdminDashboardHome from "@/app/[locale]/dashboard/(admin)/DashboardHome";
import MobileRedirect from "@/components/dashboard/MobileRedirect";
import { getAuth } from "@/lib/auth/auth";
import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";

function startOfToday(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function buildSalesSeries(
  orders: { total: number; createdAt: Date }[],
  now: Date
) {
  const start = startOfToday(addDays(now, -6));
  const series = Array(7).fill(0);
  orders.forEach((order) => {
    const day = startOfToday(order.createdAt);
    const index = Math.floor(
      (day.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)
    );
    if (index >= 0 && index < series.length) {
      series[index] += order.total;
    }
  });
  return series;
}

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const auth = await getAuth();

  if (!auth) {
    redirect("/");
  }

  if (auth.role === "ADMIN") {
    const t = await getTranslations("admin");
    const now = new Date();
    const sevenDaysAgo = addDays(now, -7);
    const startToday = startOfToday(now);
    const weekFromNow = addDays(now, 7);

    const [
      pendingOrders,
      confirmedOrders,
      fulfilledOrders,
      canceledOrders,
      pendingAccountRequests,
      todayAccountRequests,
      activePromos,
      promosEndingSoon,
      salesAggregate,
      salesOrders,
      lowStockProducts,
      missingImagesProducts,
      inventoryUnknownProducts,
      overridePrices,
      blogsDraft,
      blogsScheduled,
      blogsPublished,
      merchListsActive,
    ] = await prisma.$transaction([
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "CONFIRMED" } }),
      prisma.order.count({ where: { status: "FULFILLED" } }),
      prisma.order.count({ where: { status: "CANCELED" } }),
      prisma.accountRequest.count({ where: { status: "PENDING" } }),
      prisma.accountRequest.count({
        where: { createdAt: { gte: startToday } },
      }),
      prisma.promo.count({
        where: {
          isActive: true,
          AND: [
            { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
            { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
          ],
        },
      }),
      prisma.promo.count({
        where: {
          isActive: true,
          endsAt: { gte: now, lte: weekFromNow },
        },
      }),
      prisma.order.aggregate({
        _sum: { total: true },
        where: {
          createdAt: { gte: sevenDaysAgo },
          status: { not: "CANCELED" },
        },
      }),
      prisma.order.findMany({
        where: {
          createdAt: { gte: sevenDaysAgo },
          status: { not: "CANCELED" },
        },
        select: { total: true, createdAt: true },
      }),
      prisma.product.count({
        where: {
          inventory_qty: { lte: 10, gt: 0 },
        },
      }),
      prisma.product.count({
        where: {
          photo_file: null,
          images: { none: {} },
        },
      }),
      prisma.product.count({ where: { inventory_qty: null } }),
      prisma.overridePrice.count(),
      prisma.blog.count({ where: { status: "DRAFT" } }),
      prisma.blog.count({ where: { status: "AWAITING_PUBLICATION" } }),
      prisma.blog.count({ where: { status: "PUBLISHED" } }),
      prisma.merchList.count({ where: { isActive: true } }),
    ]);

    const metrics = {
      orders: {
        pending: pendingOrders,
        confirmed: confirmedOrders,
        fulfilled: fulfilledOrders,
        canceled: canceledOrders,
      },
      accountRequests: {
        pending: pendingAccountRequests,
        newToday: todayAccountRequests,
      },
      promos: {
        active: activePromos,
        endingSoon: promosEndingSoon,
      },
      sales: {
        totalLast7dCents: salesAggregate._sum.total ?? 0,
        dailyTotalsCents: buildSalesSeries(salesOrders, now),
      },
      catalog: {
        lowStock: lowStockProducts,
        missingImages: missingImagesProducts,
        inventoryUnknown: inventoryUnknownProducts,
        overridePrices,
      },
      content: {
        blogsDraft,
        blogsScheduled,
        blogsPublished,
        merchListsActive,
      },
    };

    return (
      <MobileRedirect redirectTo="/">
        <AdminDashboardLayout>
          <Typography variant="h5" sx={{ mb: 2, fontWeight: 600 }}>
            {t("title")}
          </Typography>
          <AdminDashboardHome locale={locale} metrics={metrics} />
        </AdminDashboardLayout>
      </MobileRedirect>
    );
  }

  redirect("/account");
}
