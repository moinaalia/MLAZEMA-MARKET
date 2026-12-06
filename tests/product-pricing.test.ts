import { describe, expect, it } from "vitest";
import { getEffectivePriceKmf } from "../src/lib/product-pricing";

describe("prix promotionnels", () => {
  const now = new Date("2026-12-05T12:00:00.000Z");

  it("applique une promotion active", () => {
    expect(getEffectivePriceKmf({
      priceKmf: 1200, promotionPriceKmf: 900,
      promotionStartsAt: new Date("2026-12-01T00:00:00.000Z"),
      promotionEndsAt: new Date("2026-12-10T00:00:00.000Z"),
    }, now)).toBe(900);
  });

  it("ignore une promotion hors période ou supérieure au prix normal", () => {
    expect(getEffectivePriceKmf({ priceKmf: 1200, promotionPriceKmf: 900, promotionStartsAt: new Date("2026-12-06T00:00:00.000Z"), promotionEndsAt: null }, now)).toBe(1200);
    expect(getEffectivePriceKmf({ priceKmf: 1200, promotionPriceKmf: 1300, promotionStartsAt: null, promotionEndsAt: null }, now)).toBe(1200);
  });
});