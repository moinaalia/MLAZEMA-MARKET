import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { isOwnerIdentity } from "./src/lib/owner-access";
import { isSessionSecretConfigured } from "./src/lib/session-secret";

export async function proxy(req: NextRequest) {
  if (process.env.NODE_ENV === "production" && req.headers.get("x-forwarded-proto") !== "https") {
    const url = req.nextUrl.clone();
    url.protocol = "https:";
    return NextResponse.redirect(url, 308);
  }
  const isApiRequest = req.nextUrl.pathname.startsWith("/api/");
  const token = req.cookies.get("mm_session")?.value;
  if (!token || !isSessionSecretConfigured()) {
    return isApiRequest ? NextResponse.json({ error: "Accès refusé" }, { status: 403 }) : NextResponse.redirect(new URL("/login", req.url));
  }
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.SESSION_SECRET));
    if (!isOwnerIdentity(payload)) {
      return isApiRequest ? NextResponse.json({ error: "Accès refusé" }, { status: 403 }) : NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  } catch {
    return isApiRequest ? NextResponse.json({ error: "Accès refusé" }, { status: 403 }) : NextResponse.redirect(new URL("/login", req.url));
  }
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };