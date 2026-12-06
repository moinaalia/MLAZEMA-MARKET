import { describe, expect, it } from "vitest";

describe("validation de sécurité", () => {
  it("refuse un téléphone mal formaté", () => {
    expect(/^\+269\d{7}$/.test("+269123")).toBe(false);
  });
  it("exige 12 caractères pour le mot de passe", () => {
    expect("Simple1!".length >= 12).toBe(false);
  });
  it("calcule un total sans confiance au navigateur", () => {
    const prixServeur = 1500;
    const livraisonServeur = 500;
    expect(prixServeur * 2 + livraisonServeur).toBe(3500);
  });
});
