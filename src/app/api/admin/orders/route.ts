import { NextRequest } from "next/server";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canTransitionOrderStatus, shouldRestoreOrderStock } from "@/lib/order-status";
import { assertSameOrigin, jsonError } from "@/lib/security";

const statusSchema = z.object({
  orderId: z.string().cuid(),
  status: z.enum(["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"]),
});

export async function GET() {
  const session = await requireOwner();
  if (!session) return jsonError("Accès refusé", 403);
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { items: { select: { nameSnapshot: true, unitPriceKmf: true, quantity: true } } },
  });
  return Response.json({ orders });
}

export async function PATCH(req: NextRequest) {
  const session = await requireOwner();
  if (!session) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const parsed = statusSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Statut ou commande invalide", 400);
  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: parsed.data.orderId },
        include: { items: { select: { productId: true, quantity: true } } },
      });
      if (!order) throw new Error("ORDER_NOT_FOUND");
      if (order.status === parsed.data.status) return;
      if (!canTransitionOrderStatus(order.status, parsed.data.status)) throw new Error("STATUS_TRANSITION_INVALID");

      if (shouldRestoreOrderStock(order.status, parsed.data.status)) {
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      const updated = await tx.order.updateMany({
        where: { id: order.id, status: order.status },
        data: { status: parsed.data.status },
      });
      if (updated.count !== 1) throw new Error("ORDER_CHANGED");
    }, { isolationLevel: "Serializable" });
    return Response.json({ ok: true });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "ORDER_NOT_FOUND") return jsonError("Commande introuvable", 404);
    if (code === "STATUS_TRANSITION_INVALID") return jsonError("Transition de statut non autorisée", 409);
    if (code === "ORDER_CHANGED" || (typeof error === "object" && error !== null && "code" in error && error.code === "P2034")) {
      return jsonError("La commande a été modifiée. Actualisez la page.", 409);
    }
    return jsonError("Mise à jour de la commande impossible", 500);
  }
}