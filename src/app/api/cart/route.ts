import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getEffectivePriceKmf } from "@/lib/product-pricing";
import { assertSameOrigin, jsonError } from "@/lib/security";

const CART_COOKIE = "mm_cart";
const addSchema = z.object({ productId: z.string().cuid(), quantity: z.number().int().min(1).max(100).default(1) });
const updateSchema = z.object({ productId: z.string().cuid(), quantity: z.number().int().min(0).max(100) });

function attachCartCookie(response: NextResponse, cartKey: string) {
  response.cookies.set(CART_COOKIE, cartKey, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

function readCartKey(value: string | undefined) {
  return z.string().uuid().safeParse(value).success ? value : undefined;
}

async function findCart(cartKey: string | undefined) {
  if (!cartKey) return null;
  return prisma.cart.findUnique({
    where: { guestKey: cartKey },
    include: { items: { include: { product: true }, orderBy: { id: "asc" } } },
  });
}

export async function GET(req: NextRequest) {
  const cartKey = readCartKey(req.cookies.get(CART_COOKIE)?.value);
  const cart = await findCart(cartKey);
  const response = NextResponse.json({
    items: cart?.items.map(({ product, quantity }) => ({
      productId: product.id,
      name: product.nameFr,
      imageUrl: product.imageUrl,
      priceKmf: getEffectivePriceKmf(product),
      available: product.available,
      stock: product.stock,
      quantity,
    })) ?? [],
  });
  return cartKey ? response : attachCartCookie(response, randomUUID());
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const parsed = addSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Produit ou quantité invalide", 400);

  const product = await prisma.product.findFirst({
    where: { id: parsed.data.productId, available: true, priceKmf: { not: null } },
    select: { id: true, stock: true },
  });
  if (!product) return jsonError("Produit indisponible", 404);

  const cartKey = readCartKey(req.cookies.get(CART_COOKIE)?.value) ?? randomUUID();
  const cart = await prisma.cart.upsert({
    where: { guestKey: cartKey },
    create: { guestKey: cartKey },
    update: {},
  });
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId: product.id } },
  });
  const quantity = (existing?.quantity ?? 0) + parsed.data.quantity;
  if (quantity > product.stock) return jsonError("La quantité demandée dépasse le stock disponible", 409);

  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId: product.id } },
    create: { cartId: cart.id, productId: product.id, quantity },
    update: { quantity },
  });
  return attachCartCookie(NextResponse.json({ ok: true }), cartKey);
}

export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const parsed = updateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Produit ou quantité invalide", 400);
  const cartKey = readCartKey(req.cookies.get(CART_COOKIE)?.value);
  const cart = await findCart(cartKey);
  if (!cart) return jsonError("Panier introuvable", 404);

  const item = cart.items.find(({ productId }) => productId === parsed.data.productId);
  if (!item) return jsonError("Article introuvable", 404);
  if (parsed.data.quantity === 0) {
    await prisma.cartItem.delete({ where: { cartId_productId: { cartId: cart.id, productId: item.productId } } });
  } else {
    if (!item.product.available || item.product.priceKmf === null || parsed.data.quantity > item.product.stock) {
      return jsonError("La quantité demandée dépasse le stock disponible", 409);
    }
    await prisma.cartItem.update({
      where: { cartId_productId: { cartId: cart.id, productId: item.productId } },
      data: { quantity: parsed.data.quantity },
    });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const cartKey = readCartKey(req.cookies.get(CART_COOKIE)?.value);
  if (!cartKey) return NextResponse.json({ ok: true });
  const cart = await prisma.cart.findUnique({ where: { guestKey: cartKey } });
  if (!cart) return NextResponse.json({ ok: true });

  const productId = req.nextUrl.searchParams.get("productId");
  if (productId) {
    const parsedId = z.string().cuid().safeParse(productId);
    if (!parsedId.success) return jsonError("Produit invalide", 400);
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId } });
  } else {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }
  return NextResponse.json({ ok: true });
}