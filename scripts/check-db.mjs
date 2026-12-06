import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const expected = {
  User: ["id", "name", "phone", "passwordHash", "role", "notificationEnabled", "suspended", "createdAt", "updatedAt"],
  Category: ["id", "nameFr", "nameSh", "slug"],
  Product: ["id", "nameFr", "nameSh", "descriptionFr", "descriptionSh", "priceKmf", "promotionPriceKmf", "promotionStartsAt", "promotionEndsAt", "stock", "imageUrl", "available", "categoryId", "createdAt", "updatedAt"],
  Cart: ["id", "userId", "guestKey", "updatedAt"],
  CartItem: ["id", "cartId", "productId", "quantity"],
  DeliveryZone: ["id", "island", "locality", "feeKmf", "active"],
  Order: ["id", "number", "userId", "customerName", "phone", "island", "locality", "quarter", "address", "instructions", "deliveryZoneId", "deliveryFeeKmf", "subtotalKmf", "totalKmf", "status", "createdAt", "updatedAt"],
  OrderItem: ["id", "orderId", "productId", "nameSnapshot", "unitPriceKmf", "quantity"],
  SiteVisit: ["id", "visitorHash", "visitedDay", "createdAt"],
  SiteSetting: ["id", "heroTitleFr", "heroTitleSh", "heroSubtitleFr", "heroSubtitleSh", "deliveryInfoFr", "deliveryInfoSh", "whatsappNumber", "updatedAt"],
  CustomerFeedback: ["id", "orderId", "rating", "comment", "status", "createdAt", "updatedAt"],
  LoyaltyAccount: ["id", "phone", "customerName", "points", "createdAt", "updatedAt"],
  LoyaltyTransaction: ["id", "accountId", "orderId", "pointsDelta", "reason", "createdAt"],
};

try {
  const database = await prisma.$queryRaw`SELECT current_database() AS name`;
  const rows = await prisma.$queryRaw`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
  `;
  const actual = new Map();
  for (const row of rows) {
    if (!actual.has(row.table_name)) actual.set(row.table_name, new Set());
    actual.get(row.table_name).add(row.column_name);
  }

  const missing = [];
  for (const [table, columns] of Object.entries(expected)) {
    const existing = actual.get(table);
    if (!existing) {
      missing.push({ table, missingColumns: columns });
      continue;
    }
    const missingColumns = columns.filter((column) => !existing.has(column));
    if (missingColumns.length) missing.push({ table, missingColumns });
  }

  console.log(`Base PostgreSQL joignable : ${database[0].name}`);
  if (missing.length) {
    console.log("Éléments absents du schéma (aucune modification effectuée) :");
    for (const item of missing) console.log(`- ${item.table}: ${item.missingColumns.join(", ")}`);
    process.exitCode = 2;
  } else {
    console.log("Toutes les tables et colonnes attendues sont présentes. Aucune modification effectuée.");
  }
} catch (error) {
  console.error("Vérification impossible. Configurez DATABASE_URL et vérifiez l’accès PostgreSQL.");
  console.error(error instanceof Error ? error.message.split("\n")[0] : "Erreur inconnue");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
