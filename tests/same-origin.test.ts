import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { assertSameOrigin } from "../src/lib/security";

describe("vérification d’origine des formulaires", () => {
  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
  });

  it("accepte la même origine locale sans configuration d’URL publique", () => {
    const request = new NextRequest("http://localhost:3000/api/cart", {
      method: "POST",
      headers: { origin: "http://localhost:3000" },
    });
    expect(assertSameOrigin(request)).toBe(true);
  });

  it("refuse une origine tierce", () => {
    const request = new NextRequest("http://localhost:3000/api/cart", {
      method: "POST",
      headers: { origin: "https://attacker.example" },
    });
    expect(assertSameOrigin(request)).toBe(false);
  });

  it("refuse les requêtes sans origine ni referer", () => {
    const request = new NextRequest("http://localhost:3000/api/cart", { method: "POST" });
    expect(assertSameOrigin(request)).toBe(false);
  });
});