import { NextRequest } from "next/server";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { productInputData, productInputSchema } from "@/lib/product-validation";
import { assertSameOrigin, jsonError } from "@/lib/security";

export async function GET() {
  const session = await requireOwner();
  if (!session) return jsonError("Accès refusé", 403);
  const products = await prisma.product.findMany({
    orderBy: { updatedAt: "desc" },
    include: { category: { select: { id: true, nameFr: true, nameSh: true } } },
  });
  return Response.json({ products }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  const session = await requireOwner();
  if (!session) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const parsed = productInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Données produit invalides", 400);
  const product = await prisma.product.create({ data: productInputData(parsed.data) });
  return Response.json(product, { status: 201 });
}
