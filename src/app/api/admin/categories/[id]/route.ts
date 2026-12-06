import { NextRequest } from "next/server";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, jsonError } from "@/lib/security";

const categorySchema = z.object({
  nameFr: z.string().trim().min(2).max(80),
  nameSh: z.string().trim().min(2).max(80),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
});

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!await requireOwner()) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const { id } = await context.params;
  if (!z.string().cuid().safeParse(id).success) return jsonError("Catégorie introuvable", 404);
  const parsed = categorySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Données catégorie invalides", 400);
  try {
    const updated = await prisma.category.updateMany({ where: { id }, data: parsed.data });
    return updated.count ? Response.json({ ok: true }) : jsonError("Catégorie introuvable", 404);
  } catch {
    return jsonError("Ce slug de catégorie existe déjà", 409);
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!await requireOwner()) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const { id } = await context.params;
  if (!z.string().cuid().safeParse(id).success) return jsonError("Catégorie introuvable", 404);
  const category = await prisma.category.findUnique({ where: { id }, select: { id: true, _count: { select: { products: true } } } });
  if (!category) return jsonError("Catégorie introuvable", 404);
  if (category._count.products) return jsonError("Déplacez ou supprimez les produits de cette catégorie avant de la retirer", 409);
  await prisma.category.delete({ where: { id } });
  return Response.json({ ok: true });
}