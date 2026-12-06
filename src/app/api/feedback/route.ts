import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { customerFeedbackSchema } from "@/lib/customer-feedback";
import { assertSameOrigin, jsonError } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const parsed = customerFeedbackSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Commentaire invalide", 400);

  const order = await prisma.order.findFirst({
    where: { number: parsed.data.orderNumber, phone: parsed.data.phone },
    select: { id: true },
  });
  if (!order) return jsonError("Commande introuvable pour ce numéro et ce téléphone", 404);
  try {
    await prisma.customerFeedback.create({
      data: { orderId: order.id, rating: parsed.data.rating, comment: parsed.data.comment },
    });
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return jsonError("Un commentaire a déjà été envoyé pour cette commande", 409);
    }
    return jsonError("Envoi du commentaire impossible", 500);
  }
}