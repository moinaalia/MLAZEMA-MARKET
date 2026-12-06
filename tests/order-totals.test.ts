import { describe, expect, it } from "vitest";
import { calculateOrderTotals } from "../src/lib/order-totals";

describe("calcul des montants de commande en KMF", () => {
  it("additionne les articles et la livraison", () => {
    expect(calculateOrderTotals([
      { unitPriceKmf: 1500, quantity: 2 },
      { unitPriceKmf: 750, quantity: 1 },
    ], 500)).toEqual({ subtotalKmf: 3750, totalKmf: 4250 });
  });

  it("refuse les frais négatifs", () => {
    expect(() => calculateOrderTotals([{ unitPriceKmf: 1000, quantity: 1 }], -1)).toThrow("TOTAL_INVALID");
  });

  it("refuse un total supérieur à la capacité du champ PostgreSQL Int", () => {
    expect(() => calculateOrderTotals([{ unitPriceKmf: 2_147_483_647, quantity: 1 }], 1)).toThrow("TOTAL_INVALID");
  });
});