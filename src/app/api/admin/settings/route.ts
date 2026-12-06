import { NextRequest } from "next/server";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, jsonError } from "@/lib/security";

const settingsSchema = z.object({
  heroTitleFr: z.string().trim().max(120),
  heroTitleSh: z.string().trim().max(120),
  heroSubtitleFr: z.string().trim().max(300),
  heroSubtitleSh: z.string().trim().max(300),
  deliveryInfoFr: z.string().trim().max(500),
  deliveryInfoSh: z.string().trim().max(500),
  whatsappNumber: z.string().regex(/^269\d{7}$/),
});

export async function GET() {
  if (!await requireOwner()) return jsonError("Accès refusé", 403);
  const settings = await prisma.siteSetting.findUnique({ where: { id: "main" } });
  return Response.json({ settings }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: NextRequest) {
  if (!await requireOwner()) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const parsed = settingsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Paramètres invalides", 400);
  const settings = await prisma.siteSetting.upsert({
    where: { id: "main" },
    create: { id: "main", ...parsed.data },
    update: parsed.data,
  });
  return Response.json({ settings });
}