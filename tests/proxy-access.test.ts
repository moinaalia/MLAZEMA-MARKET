import { beforeEach, describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import { NextRequest } from "next/server";
import { proxy } from "../proxy";

const secret = "test-only-session-secret-with-more-than-32-bytes";

async function requestAs(identity: { sub: string; role: string }, pathname = "/admin") {
  const token = await new SignJWT(identity)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(new TextEncoder().encode(secret));
  return new NextRequest(`http://localhost${pathname}`, { headers: { cookie: `mm_session=${token}` } });
}

describe("protection des routes propriétaires", () => {
  beforeEach(() => {
    process.env.SESSION_SECRET = secret;
    process.env.OWNER_USER_ID = "owner-1";
  });

  it("redirige un visiteur non connecté hors du tableau de bord", async () => {
    const response = await proxy(new NextRequest("http://localhost/admin"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/login");
  });

  it("refuse un client authentifié et garde son accès sur la boutique", async () => {
    const response = await proxy(await requestAs({ sub: "customer-1", role: "CUSTOMER" }));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/");
  });

  it("laisse passer uniquement le compte propriétaire configuré", async () => {
    const response = await proxy(await requestAs({ sub: "owner-1", role: "ADMIN" }));
    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("refuse les autres comptes administrateur", async () => {
    const response = await proxy(await requestAs({ sub: "another-admin", role: "ADMIN" }, "/api/admin/stats"));
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Accès refusé" });
  });
});