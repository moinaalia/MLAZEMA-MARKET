export type PromotionalPrice = {
  priceKmf: number | null;
  promotionPriceKmf: number | null;
  promotionStartsAt: Date | null;
  promotionEndsAt: Date | null;
};

export function getEffectivePriceKmf(product: PromotionalPrice, now = new Date()) {
  const promotionActive = product.priceKmf !== null
    && product.promotionPriceKmf !== null
    && product.promotionPriceKmf >= 0
    && product.promotionPriceKmf < product.priceKmf
    && (!product.promotionStartsAt || product.promotionStartsAt <= now)
    && (!product.promotionEndsAt || product.promotionEndsAt >= now);
  return promotionActive ? product.promotionPriceKmf : product.priceKmf;
}