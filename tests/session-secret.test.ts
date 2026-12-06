import { describe, expect, it } from "vitest";
import { isSessionSecretConfigured } from "../src/lib/session-secret";

describe("configuration de session", () => {
  it("accepte une clé suffisamment longue qui n’est pas le placeholder", () => {
    expect(isSessionSecretConfigured("a-verified-random-session-secret-with-more-than-32-bytes")).toBe(true);
  });

  it("refuse une valeur absente, trop courte ou laissée par défaut", () => {
    expect(isSessionSecretConfigured(undefined)).toBe(false);
    expect(isSessionSecretConfigured("short")).toBe(false);
    expect(isSessionSecretConfigured("replace-with-a-random-32-byte-secret" )).toBe(false);
  });
});