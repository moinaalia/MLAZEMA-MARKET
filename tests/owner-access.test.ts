import { describe, expect, it } from "vitest";
import { isOwnerIdentity } from "../src/lib/owner-access";

describe("accès propriétaire", () => {
  it("autorise uniquement l’identifiant propriétaire avec le rôle ADMIN", () => {
    expect(isOwnerIdentity({ sub: "owner-1", role: "ADMIN" }, "owner-1")).toBe(true);
    expect(isOwnerIdentity({ sub: "staff-1", role: "ADMIN" }, "owner-1")).toBe(false);
    expect(isOwnerIdentity({ sub: "owner-1", role: "STAFF" }, "owner-1")).toBe(false);
    expect(isOwnerIdentity({ sub: "customer-1", role: "CUSTOMER" }, "owner-1")).toBe(false);
  });

  it("refuse l’accès quand aucun propriétaire n’est configuré", () => {
    expect(isOwnerIdentity({ sub: "owner-1", role: "ADMIN" }, "")).toBe(false);
  });
});