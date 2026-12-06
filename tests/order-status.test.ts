import { describe, expect, it } from "vitest";
import { canTransitionOrderStatus, shouldRestoreOrderStock } from "../src/lib/order-status";

describe("transitions de commande", () => {
  it("autorise l’étape suivante et l’annulation avant livraison", () => {
    expect(canTransitionOrderStatus("PENDING", "CONFIRMED")).toBe(true);
    expect(canTransitionOrderStatus("PREPARING", "CANCELLED")).toBe(true);
  });

  it("empêche de revenir sur une commande livrée ou annulée", () => {
    expect(canTransitionOrderStatus("DELIVERED", "CANCELLED")).toBe(false);
    expect(canTransitionOrderStatus("CANCELLED", "CONFIRMED")).toBe(false);
  });

  it("ne restitue le stock qu’à l’annulation avant expédition", () => {
    expect(shouldRestoreOrderStock("CONFIRMED", "CANCELLED")).toBe(true);
    expect(shouldRestoreOrderStock("OUT_FOR_DELIVERY", "CANCELLED")).toBe(false);
  });
});