import { NextRequest } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { isSessionSecretConfigured } from "@/lib/session-secret";
import { assertSameOrigin, checkLoginRateLimit, clientIp, jsonError } from "@/lib/security";

const schema = z.object({ phone: z.string().trim().regex(/^\+?269\d{7}$/), password: z.string().min(8).max(128) });

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  if (!isSessionSecretConfigured()) return jsonError("Connexion indisponible : configurez SESSION_SECRET dans .env.local.", 503);
  if (!checkLoginRateLimit(clientIp(req))) return jsonError("Trop de tentatives. Réessayez plus tard.", 429);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Identifiants invalides", 400);
  const phone = parsed.data.phone.replace(/^\+/, "").replace(/^269/, "+269");
  let user;
  try {
    user = await prisma.user.findUnique({ where: { phone } });
  } catch {
    return jsonError("Connexion indisponible. Vérifiez la configuration de la base de données.", 503);
  }
  if (!user || user.suspended || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return jsonError("Téléphone ou mot de passe incorrect", 401);
  }
  await createSession({ sub: user.id, role: user.role, name: user.name });
  const ownerId = process.env.OWNER_USER_ID;
  const isOwner = user.role === "ADMIN" && Boolean(ownerId) && user.id === ownerId;
  return Response.json({ ok: true, redirectTo: isOwner ? "/admin" : "/" });
}
