import { NextResponse } from "next/server";
import sharp from "sharp";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { readObject } from "@/lib/media-storage";
import { mediaReferences } from "@/lib/media-usage";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const user = await getSessionUser();
  if (!user) {
    const refs = await mediaReferences(id);
    const published = [...refs.pages, ...refs.solutions, ...refs.industries, ...refs.articles].some(
      (row) => row.status === "PUBLISHED",
    );
    if (!published) return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const key = asset.optimizedKey || asset.storageKey;
  let buffer = await readObject(key);
  const size = new URL(request.url).searchParams.get("size");
  if (asset.kind === "IMAGE" && size === "thumb") {
    buffer = await sharp(buffer)
      .resize({ width: 640, height: 400, fit: "cover" })
      .webp({ quality: 74 })
      .toBuffer();
  } else if (asset.kind === "IMAGE" && size === "content") {
    buffer = await sharp(buffer)
      .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
  }
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": asset.kind === "IMAGE" ? "image/webp" : asset.mimeType,
      "Cache-Control": "no-cache",
      ETag: `"${asset.checksum}-${size || "full"}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
