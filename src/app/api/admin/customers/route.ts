import { NextRequest } from "next/server";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, jsonError } from "@/lib/security";

const schema = z.object({ userId: z.string().cuid(), suspended: z.boolean() });

export async function GET() {
  if (!await requireOwner()) return jsonError("Accès refusé", 403);
  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, phone: true, suspended: true, createdAt: true, _count: { select: { orders: true } } },
  });
  return Response.json({ customers }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: NextRequest) {
  if (!await requireOwner()) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Client invalide", 400);
  const updated = await prisma.user.updateMany({
    where: { id: parsed.data.userId, role: "CUSTOMER" },
    data: { suspended: parsed.data.suspended },
  });
  if (!updated.count) return jsonError("Client introuvable", 404);
  return Response.json({ ok: true });
}