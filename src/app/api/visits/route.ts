import { createHmac, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, jsonError } from "@/lib/security";
import { comorosCalendarDate } from "@/lib/visit-date";

const VISITOR_COOKIE = "mm_visitor";
const visitorSchema = z.object({ visitorId: z.string().uuid().optional() });

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const hashSecret = process.env.VISITOR_HASH_SECRET || process.env.SESSION_SECRET;
  if (!hashSecret) return jsonError("Compteur momentanément indisponible", 503);

  const body = visitorSchema.safeParse(await req.json().catch(() => null));
  const currentVisitor = req.cookies.get(VISITOR_COOKIE)?.value;
  const visitorId = z.string().uuid().safeParse(currentVisitor).success
    ? currentVisitor!
    : body.success && body.data.visitorId ? body.data.visitorId : randomUUID();
  const visitorHash = createHmac("sha256", hashSecret).update(visitorId).digest("hex");
  const visitedDay = comorosCalendarDate();

  await prisma.siteVisit.upsert({
    where: { visitorHash_visitedDay: { visitorHash, visitedDay } },
    create: { visitorHash, visitedDay },
    update: {},
  });
  const [uniqueVisitors] = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(DISTINCT "visitorHash")::bigint AS count FROM "SiteVisit"
  `;

  const todayCount = await prisma.siteVisit.count({ where: { visitedDay } });
  const totalCount = await prisma.siteVisit.count();

  const response = NextResponse.json({
    uniqueVisitors: Number(uniqueVisitors?.count ?? 0),
    todayVisits: todayCount,
    totalVisits: totalCount,
  });
  response.cookies.set(VISITOR_COOKIE, visitorId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}