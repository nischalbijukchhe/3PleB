import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { readObject } from "@/lib/media-storage";
import { mediaReferences } from "@/lib/media-usage";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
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
  const buffer = await readObject(key);
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": asset.kind === "IMAGE" ? "image/webp" : asset.mimeType,
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
