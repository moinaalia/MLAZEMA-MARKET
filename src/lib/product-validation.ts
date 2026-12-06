import { z } from "zod";

export const productInputSchema = z.object({
  nameFr: z.string().trim().min(2).max(120),
  nameSh: z.string().trim().min(2).max(120),
  descriptionFr: z.string().max(2000).default(""),
  descriptionSh: z.string().max(2000).default(""),
  priceKmf: z.number().int().min(0).max(2_000_000_000).nullable(),
  promotionPriceKmf: z.number().int().min(0).max(2_000_000_000).nullable().default(null),
  promotionStartsAt: z.string().datetime().nullable().default(null),
  promotionEndsAt: z.string().datetime().nullable().default(null),
  stock: z.number().int().min(0).max(100_000),
  available: z.boolean(),
  categoryId: z.string().cuid(),
  imageUrl: z.string().startsWith("/uploads/products/").max(512).nullable().default(null),
}).superRefine((product, context) => {
  if (product.promotionPriceKmf !== null && (product.priceKmf === null || product.promotionPriceKmf >= product.priceKmf)) {
    context.addIssue({ code: "custom", path: ["promotionPriceKmf"], message: "Le prix promotionnel doit être inférieur au prix normal." });
  }
  if (product.promotionStartsAt && product.promotionEndsAt && new Date(product.promotionStartsAt) >= new Date(product.promotionEndsAt)) {
    context.addIssue({ code: "custom", path: ["promotionEndsAt"], message: "La fin doit être après le début." });
  }
});

export function productInputData(product: z.infer<typeof productInputSchema>) {
  return {
    ...product,
    promotionStartsAt: product.promotionStartsAt ? new Date(product.promotionStartsAt) : null,
    promotionEndsAt: product.promotionEndsAt ? new Date(product.promotionEndsAt) : null,
  };
}