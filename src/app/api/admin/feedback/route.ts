import { NextRequest } from "next/server";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, jsonError } from "@/lib/security";

const schema = z.object({ feedbackId: z.string().cuid(), status: z.enum(["NEW", "REVIEWED"]) });

export async function GET() {
  if (!await requireOwner()) return jsonError("Accès refusé", 403);
  const feedback = await prisma.customerFeedback.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { order: { select: { number: true, customerName: true, phone: true } } },
  });
  return Response.json({ feedback }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: NextRequest) {
  if (!await requireOwner()) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Commentaire invalide", 400);
  const updated = await prisma.customerFeedback.updateMany({
    where: { id: parsed.data.feedbackId },
    data: { status: parsed.data.status },
  });
  if (!updated.count) return jsonError("Commentaire introuvable", 404);
  return Response.json({ ok: true });
}