import { describe, expect, it } from "vitest";
import { summarizeOrders } from "../src/lib/sales-summary";

describe("résumé du suivi des commandes", () => {
  it("compte toutes les commandes, sépare les rejets et ne considère comme ventes que les commandes livrées", () => {
    expect(summarizeOrders([
      { status: "PENDING", count: 2, totalKmf: 5000 },
      { status: "DELIVERED", count: 3, totalKmf: 12000 },
      { status: "CANCELLED", count: 1, totalKmf: 3000 },
    ])).toEqual({ orders: 6, rejectedOrders: 1, salesCount: 3, salesKmf: 12000 });
  });

  it("renvoie des zéros quand il n’y a aucune commande", () => {
    expect(summarizeOrders([])).toEqual({ orders: 0, rejectedOrders: 0, salesCount: 0, salesKmf: 0 });
  });
});