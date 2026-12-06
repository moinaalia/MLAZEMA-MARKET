import { NextRequest } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { isSessionSecretConfigured } from "@/lib/session-secret";
import { assertSameOrigin, checkMutationRateLimit, clientIp, jsonError } from "@/lib/security";

const schema = z.object({ name: z.string().trim().min(2).max(80), phone: z.string().trim().regex(/^\+269\d{7}$/), password: z.string().min(12).max(128).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/) });

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  if (!isSessionSecretConfigured()) return jsonError("Inscription indisponible : configurez SESSION_SECRET dans .env.local.", 503);
  if (!checkMutationRateLimit(clientIp(req), "register", 5, 60 * 60 * 1000)) return jsonError("Trop de créations de compte. Réessayez plus tard.", 429);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Données invalides", 400);
  try {
    const exists = await prisma.user.findUnique({ where: { phone: parsed.data.phone } });
    if (exists) return jsonError("Ce numéro possède déjà un compte", 409);
    const user = await prisma.user.create({
      data: { name: parsed.data.name, phone: parsed.data.phone, passwordHash: await bcrypt.hash(parsed.data.password, 12) },
    });
    await createSession({ sub: user.id, role: user.role, name: user.name });
  } catch {
    return jsonError("Inscription indisponible. Vérifiez la configuration de la base de données.", 503);
  }
  return Response.json({ ok: true, redirectTo: "/" }, { status: 201 });
}
