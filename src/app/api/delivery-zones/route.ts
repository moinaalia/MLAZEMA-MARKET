import { prisma } from "@/lib/prisma";

export async function GET() {
  const zones = await prisma.deliveryZone.findMany({
    where: { active: true },
    select: { id: true, island: true, locality: true, feeKmf: true },
    orderBy: [{ island: "asc" }, { locality: "asc" }],
  });
  return Response.json({ zones });
}