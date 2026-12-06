import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest } from "next/server";
import { requireOwner } from "@/lib/auth";
import { assertSameOrigin, jsonError } from "@/lib/security";

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const imageTypes = new Map([
  ["image/jpeg", { extension: "jpg", signature: (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff }],
  ["image/png", { extension: "png", signature: (bytes: Uint8Array) => bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 }],
  ["image/webp", { extension: "webp", signature: (bytes: Uint8Array) => String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP" }],
]);

export async function POST(req: NextRequest) {
  const session = await requireOwner();
  if (!session) return jsonError("Accès refusé", 403);
  if (!assertSameOrigin(req)) return jsonError("Origine invalide", 403);
  const form = await req.formData().catch(() => null);
  const file = form?.get("image");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_FILE_SIZE) return jsonError("Image invalide (4 Mo maximum)", 400);
  const imageType = imageTypes.get(file.type);
  if (!imageType) return jsonError("Formats acceptés : JPEG, PNG et WebP", 400);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!imageType.signature(bytes)) return jsonError("Le contenu du fichier ne correspond pas à une image valide", 400);

  const directory = path.join(process.cwd(), "public", "uploads", "products");
  await mkdir(directory, { recursive: true });
  const fileName = `${randomUUID()}.${imageType.extension}`;
  await writeFile(path.join(directory, fileName), bytes, { flag: "wx" });
  return Response.json({ imageUrl: `/uploads/products/${fileName}` }, { status: 201 });
}