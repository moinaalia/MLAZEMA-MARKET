import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/security";
import { comorosDateDaysAgo } from "@/lib/visit-date";
import { summarizeOrders } from "@/lib/sales-summary";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!await requireOwner()) return jsonError("Accès refusé", 403);
  const now = new Date();
  const today = comorosDateDaysAgo(now, 0);
  const tomorrow = comorosDateDaysAgo(now, -1);
  const sevenDaysAgo = comorosDateDaysAgo(now, 6);
  const thirtyDaysAgo = comorosDateDaysAgo(now, 29);

  const [totalVisits, uniqueVisitors, todayVisits, lastSevenDays, lastThirtyDays, orderStatuses, todayStatusGroups, todayOrders, uniqueCustomers, feedbackCount] = await Promise.all([
    prisma.siteVisit.count(),
    prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(DISTINCT "visitorHash")::bigint AS count FROM "SiteVisit"
    `,
    prisma.siteVisit.count({ where: { visitedDay: { gte: today } } }),
    prisma.siteVisit.count({ where: { visitedDay: { gte: sevenDaysAgo } } }),
    prisma.siteVisit.count({ where: { visitedDay: { gte: thirtyDaysAgo } } }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true }, _sum: { totalKmf: true } }),
    prisma.order.groupBy({
      where: { createdAt: { gte: today, lt: tomorrow } },
      by: ["status"],
      _count: { _all: true },
      _sum: { totalKmf: true },
    }),
    prisma.order.findMany({
      where: { createdAt: { gte: today, lt: tomorrow } },
      orderBy: { createdAt: "desc" },
      select: { id: true, number: true, customerName: true, phone: true, totalKmf: true, status: true, createdAt: true },
    }),
    prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(DISTINCT "phone")::bigint AS count FROM "Order"
    `,
    prisma.customerFeedback.count(),
  ]);

  const orderSummary = summarizeOrders(orderStatuses.map((group) => ({
    status: group.status,
    count: group._count._all,
    totalKmf: group._sum.totalKmf,
  })));
  const todaySummary = summarizeOrders(todayStatusGroups.map((group) => ({
    status: group.status,
    count: group._count._all,
    totalKmf: group._sum.totalKmf,
  })));
  const todayClients = new Map<string, { name: string; phone: string; orders: number; amountKmf: number }>();
  for (const order of todayOrders) {
    const current = todayClients.get(order.phone);
    todayClients.set(order.phone, {
      name: order.customerName,
      phone: order.phone,
      orders: (current?.orders ?? 0) + 1,
      amountKmf: (current?.amountKmf ?? 0) + (order.status === "DELIVERED" ? order.totalKmf : 0),
    });
  }

  return Response.json({
    totalVisits,
    uniqueVisitorsEstimated: Number(uniqueVisitors[0]?.count ?? 0),
    todayVisits,
    lastSevenDays,
    lastThirtyDays,
    dashboard: {
      customers: Number(uniqueCustomers[0]?.count ?? 0),
      ...orderSummary,
      comments: feedbackCount,
    },
    today: {
      clients: todayClients.size,
      orders: todaySummary.orders,
      rejectedOrders: todaySummary.rejectedOrders,
      salesCount: todaySummary.salesCount,
      salesKmf: todaySummary.salesKmf,
      clientRows: Array.from(todayClients.values()),
      orderRows: todayOrders.map((order) => ({ ...order, createdAt: order.createdAt.toISOString() })),
    },
  }, { headers: { "Cache-Control": "no-store" } });
}