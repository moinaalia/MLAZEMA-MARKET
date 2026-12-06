import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import AdminWorkspace from "./workspace";
import OwnerTools from "./owner-tools";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await requireOwner();
  if (!session) redirect("/login");
  const [orders, zones] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { items: { select: { nameSnapshot: true, unitPriceKmf: true, quantity: true } } },
    }),
    prisma.deliveryZone.findMany({ orderBy: [{ island: "asc" }, { locality: "asc" }] }),
  ]);
  return (
    <main className="admin-page">
      <div className="content-width">
        <p className="eyebrow">MLAZEMA MARKET</p>
        <h1>Administration</h1>
        <p>Bonjour {session.name}</p>
        <OwnerTools />
        <AdminWorkspace initialOrders={orders.map((order) => ({ ...order, createdAt: order.createdAt.toISOString() }))} initialZones={zones} />
      </div>
    </main>
  );
}
