import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
import type { Role } from "@prisma/client";
import { isOwnerIdentity } from "@/lib/owner-access";
import { prisma } from "@/lib/prisma";
import { isSessionSecretConfigured } from "@/lib/session-secret";

const COOKIE = "mm_session";
const secret = () => {
  if (!isSessionSecretConfigured()) throw new Error("SESSION_SECRET is not configured");
  return new TextEncoder().encode(process.env.SESSION_SECRET);
};

export type Session = { sub: string; role: Role; name: string };

export async function createSession(payload: Session) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

export async function getSession(): Promise<Session | null> {
  if (!isSessionSecretConfigured()) return null;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as Session;
  } catch {
    return null;
  }
}

export async function requireRole(roles: Role[]) {
  const session = await getSession();
  if (!session || !roles.includes(session.role)) return null;
  return session;
}

export async function requireOwner() {
  const session = await getSession();
  if (!session || !isOwnerIdentity(session)) return null;
  const owner = await prisma.user.findFirst({
    where: { id: session.sub, role: "ADMIN", suspended: false },
    select: { id: true },
  });
  if (!owner) return null;
  return session;
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}
