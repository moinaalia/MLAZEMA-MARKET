import { prisma } from "@/lib/prisma";
import { getEffectivePriceKmf } from "@/lib/product-pricing";
import { jsonError } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
  const [products, categories, zones, settings] = await Promise.all([
    prisma.product.findMany({
      where: { available: true, priceKmf: { not: null }, stock: { gt: 0 } },
      select: {
        id: true,
        nameFr: true,
        nameSh: true,
        descriptionFr: true,
        descriptionSh: true,
        priceKmf: true,
        promotionPriceKmf: true,
        promotionStartsAt: true,
        promotionEndsAt: true,
        stock: true,
        imageUrl: true,
        category: { select: { id: true, nameFr: true, nameSh: true, slug: true } },
      },
      orderBy: { nameFr: "asc" },
    }),
    prisma.category.findMany({
      orderBy: { nameFr: "asc" },
      select: { id: true, nameFr: true, nameSh: true, slug: true },
    }),
    prisma.deliveryZone.findMany({
      where: { active: true },
      orderBy: [{ island: "asc" }, { locality: "asc" }],
      select: { id: true, island: true, locality: true, feeKmf: true },
    }),
    prisma.siteSetting.findUnique({
      where: { id: "main" },
      select: { heroTitleFr: true, heroTitleSh: true, heroSubtitleFr: true, heroSubtitleSh: true, deliveryInfoFr: true, deliveryInfoSh: true, whatsappNumber: true },
    }),
  ]);
  const now = new Date();
  return Response.json({
    products: products.map(({ promotionStartsAt, promotionEndsAt, ...product }) => {
      const promotionActive = product.promotionPriceKmf !== null
        && product.priceKmf !== null
        && product.promotionPriceKmf < product.priceKmf
        && (!promotionStartsAt || promotionStartsAt <= now)
        && (!promotionEndsAt || promotionEndsAt >= now);
      return {
        ...product,
        basePriceKmf: product.priceKmf,
        priceKmf: getEffectivePriceKmf({ ...product, promotionStartsAt, promotionEndsAt }, now),
        promotionPriceKmf: promotionActive ? product.promotionPriceKmf : null,
      };
    }),
    categories,
    deliveryZones: zones,
    settings: {
      heroTitleFr: settings?.heroTitleFr ?? "",
      heroTitleSh: settings?.heroTitleSh ?? "",
      heroSubtitleFr: settings?.heroSubtitleFr ?? "",
      heroSubtitleSh: settings?.heroSubtitleSh ?? "",
      deliveryInfoFr: settings?.deliveryInfoFr ?? "",
      deliveryInfoSh: settings?.deliveryInfoSh ?? "",
      whatsappNumber: settings?.whatsappNumber ?? "2694626213",
    },
  }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return jsonError("Catalogue indisponible. Configurez et vérifiez la base PostgreSQL.", 503);
  }
}