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

export async function GET() {
  if (!await requireOwner()) return jsonError("Accès refusé", 403);
  const categories = await prisma.category.findMany({
    orderBy: { nameFr: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return Response.json({ categories });
}

export async function POST(req: NextRequest) {
  if (!await requireOwner()) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const parsed = categorySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Données catégorie invalides", 400);
  try {
    const category = await prisma.category.create({ data: parsed.data });
    return Response.json({ category }, { status: 201 });
  } catch {
    return jsonError("Ce slug de catégorie existe déjà", 409);
  }
}