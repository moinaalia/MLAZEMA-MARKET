import { NextRequest } from "next/server";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, jsonError } from "@/lib/security";

const createSchema = z.object({
  island: z.string().trim().min(2).max(40),
  locality: z.string().trim().min(2).max(80),
  feeKmf: z.number().int().min(0).max(2_000_000_000),
});
const updateSchema = z.object({
  id: z.string().cuid(),
  feeKmf: z.number().int().min(0).max(2_000_000_000),
  active: z.boolean(),
});

export async function POST(req: NextRequest) {
  const session = await requireOwner();
  if (!session) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Zone ou frais invalides", 400);
  const zone = await prisma.deliveryZone.create({ data: parsed.data });
  return Response.json({ zone }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await requireOwner();
  if (!session) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const parsed = updateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Zone ou frais invalides", 400);
  const updated = await prisma.deliveryZone.updateMany({
    where: { id: parsed.data.id },
    data: { feeKmf: parsed.data.feeKmf, active: parsed.data.active },
  });
  if (updated.count === 0) return jsonError("Zone introuvable", 404);
  return Response.json({ ok: true });
}