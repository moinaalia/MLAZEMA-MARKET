import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const zones = [
  { island: "Grande Comore", locality: "Bambao", feeKmf: 250, active: true },
  { island: "Grande Comore", locality: "Hambou", feeKmf: 500, active: true },
  { island: "Grande Comore", locality: "Mbadjini", feeKmf: 750, active: true },
];

try {
  for (const zone of zones) {
    const existing = await prisma.deliveryZone.findFirst({
      where: { island: zone.island, locality: zone.locality },
    });

    if (existing) {
      await prisma.deliveryZone.update({
        where: { id: existing.id },
        data: { feeKmf: zone.feeKmf, active: zone.active },
      });
    } else {
      await prisma.deliveryZone.create({ data: zone });
    }
  }

  console.log("Zones de livraison configurées : Bambao 250 KMF, Hambou 500 KMF, Mbadjini 750 KMF.");
} finally {
  await prisma.$disconnect();
}
