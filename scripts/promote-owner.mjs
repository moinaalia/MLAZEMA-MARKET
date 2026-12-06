import { createInterface } from "node:readline/promises";
import { existsSync } from "node:fs";
import { stdin, stdout } from "node:process";
import { PrismaClient } from "@prisma/client";

if (!process.env.DATABASE_URL && existsSync(".env.local")) process.loadEnvFile(".env.local");

const prisma = new PrismaClient();
const prompt = createInterface({ input: stdin, output: stdout });

try {
  if (!process.env.DATABASE_URL) throw new Error("Configurez DATABASE_URL avant de promouvoir un compte.");

  const phone = (await prompt.question("Téléphone du compte propriétaire existant (+269...) : ")).trim();
  if (!/^\+269\d{7}$/.test(phone)) throw new Error("Format attendu : +269 suivi de 7 chiffres.");

  const user = await prisma.user.findUnique({
    where: { phone },
    select: { id: true, role: true, suspended: true },
  });
  if (!user) throw new Error("Aucun compte ne correspond à ce téléphone. Créez d’abord le compte via /register.");
  if (user.suspended) throw new Error("Ce compte est suspendu. Réactivez-le avant la promotion.");

  const configuredOwnerId = process.env.OWNER_USER_ID;
  if (configuredOwnerId && configuredOwnerId !== user.id) {
    throw new Error("OWNER_USER_ID pointe déjà vers un autre compte. Modifiez la configuration explicitement avant de continuer.");
  }

  stdout.write(`Compte trouvé; rôle actuel : ${user.role}. Aucun mot de passe ne sera demandé ou modifié.\n`);
  const confirmation = await prompt.question("Tapez PROMOUVOIR pour accorder le rôle ADMIN à ce compte : ");
  if (confirmation !== "PROMOUVOIR") throw new Error("Opération annulée.");

  await prisma.user.update({ where: { id: user.id }, data: { role: "ADMIN" } });
  stdout.write(`Rôle ADMIN attribué. Ajoutez OWNER_USER_ID=${user.id} à .env.local, puis redémarrez Next.js.\n`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Échec de la configuration du propriétaire.");
  process.exitCode = 1;
} finally {
  prompt.close();
  await prisma.$disconnect();
}
