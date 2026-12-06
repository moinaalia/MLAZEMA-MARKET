import { describe, expect, it } from "vitest";
import { customerFeedbackSchema } from "../src/lib/customer-feedback";

describe("avis client associé à une commande", () => {
  it("accepte une note et un commentaire avec le format téléphone local", () => {
    expect(customerFeedbackSchema.safeParse({
      orderNumber: "MM-12345678",
      phone: "+2691234567",
      rating: 5,
      comment: "Livraison ponctuelle, merci.",
    }).success).toBe(true);
  });

  it("refuse une note hors limites, un téléphone invalide et un commentaire trop court", () => {
    expect(customerFeedbackSchema.safeParse({ orderNumber: "MM-12345678", phone: "+2691234567", rating: 6, comment: "Avis valide." }).success).toBe(false);
    expect(customerFeedbackSchema.safeParse({ orderNumber: "MM-12345678", phone: "123", rating: 4, comment: "Avis valide." }).success).toBe(false);
    expect(customerFeedbackSchema.safeParse({ orderNumber: "MM-12345678", phone: "+2691234567", rating: 4, comment: "Non." }).success).toBe(false);
  });
});