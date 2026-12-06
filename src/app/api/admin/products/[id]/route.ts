import { NextRequest } from "next/server";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { productInputData, productInputSchema } from "@/lib/product-validation";
import { assertSameOrigin, jsonError } from "@/lib/security";

const idSchema = z.string().cuid();

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await requireOwner();
  if (!session) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const { id } = await context.params;
  if (!idSchema.safeParse(id).success) return jsonError("Produit introuvable", 404);
  const parsed = productInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Données produit invalides", 400);
  const updated = await prisma.product.updateMany({ where: { id }, data: productInputData(parsed.data) });
  if (!updated.count) return jsonError("Produit introuvable", 404);
  return Response.json({ ok: true });
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await requireOwner();
  if (!session) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const { id } = await context.params;
  if (!idSchema.safeParse(id).success) return jsonError("Produit introuvable", 404);

  const product = await prisma.product.findUnique({
    where: { id },
    select: { id: true, orderItems: { select: { id: true }, take: 1 } },
  });
  if (!product) return jsonError("Produit introuvable", 404);
  if (product.orderItems.length) {
    await prisma.product.update({ where: { id }, data: { available: false, stock: 0 } });
    return Response.json({ ok: true, archived: true });
  }
  await prisma.$transaction(async (tx) => {
    await tx.cartItem.deleteMany({ where: { productId: id } });
    await tx.product.delete({ where: { id } });
  });
  return Response.json({ ok: true, archived: false });
}