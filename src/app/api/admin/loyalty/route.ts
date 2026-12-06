import { NextRequest } from "next/server";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, jsonError } from "@/lib/security";

const schema = z.object({
  phone: z.string().trim().regex(/^\+269\d{7}$/),
  pointsDelta: z.number().int().min(-100_000).max(100_000).refine((value) => value !== 0),
  reason: z.string().trim().min(3).max(160),
});

export async function GET() {
  if (!await requireOwner()) return jsonError("Accès refusé", 403);
  const [accounts, orderCustomers] = await Promise.all([
    prisma.loyaltyAccount.findMany({
      orderBy: [{ points: "desc" }, { customerName: "asc" }],
      include: { transactions: { orderBy: { createdAt: "desc" }, take: 5 } },
    }),
    prisma.$queryRaw<Array<{ phone: string; customerName: string }>>`
      SELECT DISTINCT ON ("phone") "phone", "customerName"
      FROM "Order"
      ORDER BY "phone", "createdAt" DESC
    `,
  ]);
  const knownPhones = new Set(accounts.map((account) => account.phone));
  const historicalAccounts = orderCustomers
    .filter((customer) => !knownPhones.has(customer.phone))
    .map((customer) => ({ ...customer, id: `history-${customer.phone}`, points: 0, transactions: [] }));
  const allAccounts = [...accounts, ...historicalAccounts]
    .sort((left, right) => right.points - left.points || left.customerName.localeCompare(right.customerName, "fr"));
  return Response.json({ accounts: allAccounts }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: NextRequest) {
  if (!await requireOwner()) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Modification de points invalide", 400);

  try {
    await prisma.$transaction(async (tx) => {
      const historicalOrder = await tx.order.findFirst({
        where: { phone: parsed.data.phone },
        orderBy: { createdAt: "desc" },
        select: { customerName: true },
      });
      if (!historicalOrder) throw new Error("LOYALTY_ACCOUNT_NOT_FOUND");
      const account = await tx.loyaltyAccount.upsert({
        where: { phone: parsed.data.phone },
        create: { phone: parsed.data.phone, customerName: historicalOrder.customerName },
        update: {},
      });
      const updated = await tx.loyaltyAccount.updateMany({
        where: { id: account.id, points: { gte: Math.max(0, -parsed.data.pointsDelta) } },
        data: { points: { increment: parsed.data.pointsDelta } },
      });
      if (!updated.count) throw new Error("LOYALTY_POINTS_INSUFFICIENT");
      await tx.loyaltyTransaction.create({
        data: { accountId: account.id, pointsDelta: parsed.data.pointsDelta, reason: parsed.data.reason },
      });
    }, { isolationLevel: "Serializable" });
    return Response.json({ ok: true });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "LOYALTY_ACCOUNT_NOT_FOUND") return jsonError("Compte fidélité introuvable", 404);
    if (code === "LOYALTY_POINTS_INSUFFICIENT") return jsonError("Le solde ne peut pas devenir négatif", 409);
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2034") {
      return jsonError("Solde modifié simultanément. Réessayez.", 409);
    }
    return jsonError("Modification des points impossible", 500);
  }
}