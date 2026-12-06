import { NextRequest, NextResponse } from "next/server";

const attempts = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(ip: string) {
  return checkRateLimit(ip, "login", 5, 15 * 60 * 1000);
}

const mutationAttempts = new Map<string, { count: number; resetAt: number }>();

export function checkMutationRateLimit(ip: string, action: string, limit = 20, windowMs = 10 * 60 * 1000) {
  return checkRateLimit(ip, action, limit, windowMs, mutationAttempts);
}

function checkRateLimit(ip: string, action: string, limit: number, windowMs: number, store = attempts) {
  const key = `${action}:${ip}`;
  const now = Date.now();
  const record = store.get(key);
  if (!record || record.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (record.count >= limit) return false;
  record.count += 1;
  return true;
}

export function assertSameOrigin(req: NextRequest) {
  if (req.method === "GET" || req.method === "HEAD") return true;
  const origin = req.headers.get("origin") || (req.headers.get("referer") ? new URL(req.headers.get("referer")!).origin : null);
  if (!origin) return false;

  const validOrigins = new Set<string>();
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    try { validOrigins.add(new URL(process.env.NEXT_PUBLIC_SITE_URL).origin); } catch {}
  }
  try { validOrigins.add(req.nextUrl.origin); } catch {}
  if (process.env.NODE_ENV === "production") validOrigins.add("https://mlazema-market.onrender.com");

  return validOrigins.has(origin);
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function clientIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
