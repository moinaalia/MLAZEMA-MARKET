import { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateOrderTotals } from "@/lib/order-totals";
import { getEffectivePriceKmf } from "@/lib/product-pricing";
import { assertSameOrigin, checkMutationRateLimit, clientIp, jsonError } from "@/lib/security";

const schema = z.object({
  customerName: z.string().trim().min(2).max(80), phone: z.string().trim().regex(/^\+269\d{7}$/),
  quarter: z.string().trim().min(2).max(80), address: z.string().trim().min(5).max(300),
  instructions: z.string().trim().max(500).default(""), deliveryZoneId: z.string().cuid(),
  paymentMethod: z.enum(["CASH", "MVOLA"]),
});

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Informations de commande invalides", 400);
  const cartKey = z.string().uuid().safeParse(req.cookies.get("mm_cart")?.value).success
    ? req.cookies.get("mm_cart")?.value
    : undefined;
  if (!cartKey) return jsonError("Votre panier est vide", 400);
  const session = await getSession();
  if (!checkMutationRateLimit(clientIp(req), "order", 10, 10 * 60 * 1000)) return jsonError("Trop de commandes. Réessayez plus tard.", 429);

  try {
    const order = await prisma.$transaction(async (tx) => {
      const zone = await tx.deliveryZone.findFirst({ where: { id: parsed.data.deliveryZoneId, active: true } });
      if (!zone || zone.feeKmf < 0) throw new Error("ZONE_INVALID");
      const cart = await tx.cart.findUnique({
        where: { guestKey: cartKey },
        include: { items: { include: { product: true } } },
      });
      if (!cart || cart.items.length === 0) throw new Error("CART_EMPTY");
      const snapshots = [] as Array<{ productId: string; nameSnapshot: string; unitPriceKmf: number; quantity: number }>;
      const now = new Date();
      for (const item of cart.items) {
        const product = item.product;
        const unitPriceKmf = getEffectivePriceKmf(product, now);
        if (!product.available || unitPriceKmf === null || product.stock < item.quantity) throw new Error("PRODUCT_INVALID");
        const updated = await tx.product.updateMany({
          where: {
            id: product.id,
            available: true,
            stock: { gte: item.quantity },
            priceKmf: product.priceKmf,
            promotionPriceKmf: product.promotionPriceKmf,
            promotionStartsAt: product.promotionStartsAt,
            promotionEndsAt: product.promotionEndsAt,
          },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count !== 1) throw new Error("PRODUCT_INVALID");
        snapshots.push({ productId: product.id, nameSnapshot: product.nameFr, unitPriceKmf, quantity: item.quantity });
      }
      const { subtotalKmf, totalKmf } = calculateOrderTotals(snapshots, zone.feeKmf);
      const number = `MM-${randomUUID().replaceAll("-", "").toUpperCase()}`;
      const created = await tx.order.create({ data: {
        number, userId: session?.sub, customerName: parsed.data.customerName, phone: parsed.data.phone,
        island: zone.island, locality: zone.locality, quarter: parsed.data.quarter, address: parsed.data.address,
        instructions: parsed.data.instructions, deliveryZoneId: zone.id, deliveryFeeKmf: zone.feeKmf,
        subtotalKmf, totalKmf, paymentMethod: parsed.data.paymentMethod,
        items: { create: snapshots },
      } });
      await tx.loyaltyAccount.upsert({
        where: { phone: parsed.data.phone },
        create: { phone: parsed.data.phone, customerName: parsed.data.customerName },
        update: { customerName: parsed.data.customerName },
      });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return created;
    }, { isolationLevel: "Serializable" });
    const settings = await prisma.siteSetting.findUnique({ where: { id: "main" }, select: { whatsappNumber: true } });
    return Response.json({ ok: true, number: order.number, subtotalKmf: order.subtotalKmf, deliveryFeeKmf: order.deliveryFeeKmf, totalKmf: order.totalKmf, whatsappNumber: settings?.whatsappNumber ?? "2694626213" }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "ZONE_INVALID") return jsonError("Zone de livraison invalide", 400);
    if (code === "CART_EMPTY") return jsonError("Votre panier est vide", 400);
    if (code === "PRODUCT_INVALID") return jsonError("Produit, prix ou stock invalide", 409);
    if (code === "TOTAL_INVALID") return jsonError("Le montant de commande dépasse la limite autorisée", 409);
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2034") {
      return jsonError("Le stock a changé pendant la commande. Vérifiez votre panier.", 409);
    }
    return jsonError("Commande impossible", 500);
  }
}
