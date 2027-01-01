import { createHash, randomUUID } from "crypto";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";
import sharp from "sharp";

export const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
export const ALLOWED_DOCUMENT_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export function maxUploadBytes() {
  return Number(process.env.MEDIA_MAX_BYTES || 10 * 1024 * 1024);
}

function localRoot() {
  return path.resolve(process.env.MEDIA_LOCAL_DIR || "./storage/uploads");
}

export function checksum(buffer: Buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

async function writeLocal(key: string, buffer: Buffer) {
  const full = path.join(localRoot(), key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buffer);
}

async function readLocal(key: string) {
  return readFile(path.join(localRoot(), key));
}

async function deleteLocal(key: string) {
  await unlink(path.join(localRoot(), key)).catch(() => undefined);
}

async function s3Client() {
  const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = await import("@aws-sdk/client-s3");
  const client = new S3Client({
    region: process.env.S3_REGION || "us-east-1",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
    },
  });
  return { client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, bucket: process.env.S3_BUCKET || "" };
}

export async function storeObject(key: string, buffer: Buffer, mimeType: string) {
  if ((process.env.MEDIA_STORAGE || "local") === "s3") {
    const { client, PutObjectCommand, bucket } = await s3Client();
    await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: buffer, ContentType: mimeType }));
    return;
  }
  await writeLocal(key, buffer);
}

export async function readObject(key: string) {
  if ((process.env.MEDIA_STORAGE || "local") === "s3") {
    const { client, GetObjectCommand, bucket } = await s3Client();
    const result = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const bytes = await result.Body?.transformToByteArray();
    if (!bytes) throw new Error("Media object missing");
    return Buffer.from(bytes);
  }
  return readLocal(key);
}

export async function deleteObject(key: string) {
  if ((process.env.MEDIA_STORAGE || "local") === "s3") {
    const { client, DeleteObjectCommand, bucket } = await s3Client();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    return;
  }
  await deleteLocal(key);
}

export async function prepareUpload(file: File) {
  if (file.size <= 0 || file.size > maxUploadBytes()) {
    throw new Error(`File must be between 1 byte and ${maxUploadBytes()} bytes`);
  }
  const mimeType = file.type;
  const isImage = ALLOWED_IMAGE_TYPES.has(mimeType);
  const isDocument = ALLOWED_DOCUMENT_TYPES.has(mimeType);
  if (!isImage && !isDocument) {
    throw new Error("Unsupported file type");
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const id = randomUUID();
  const ext = isImage ? "webp" : path.extname(file.name).toLowerCase() || ".bin";
  const storageKey = `${isImage ? "images" : "documents"}/${id}${isImage ? ".original" : ext}`;
  let optimizedKey: string | null = null;
  let width: number | null = null;
  let height: number | null = null;
  let stored = buffer;
  const storedMime = mimeType;

  if (isImage) {
    const image = sharp(buffer, { failOn: "none" }).rotate();
    const meta = await image.metadata();
    width = meta.width ?? null;
    height = meta.height ?? null;
    if (!width || !height || width < 64 || height < 64) {
      throw new Error("Images must be at least 64 pixels on each side so they can be shown on the public site");
    }
    const optimized = await image
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
    optimizedKey = `images/${id}.webp`;
    await storeObject(storageKey, buffer, mimeType);
    await storeObject(optimizedKey, optimized, "image/webp");
  } else {
    stored = buffer;
    await storeObject(storageKey, stored, storedMime);
  }

  return {
    filename: `${id}${ext}`,
    originalName: file.name.slice(0, 180),
    mimeType: isImage ? "image/webp" : mimeType,
    kind: isImage ? ("IMAGE" as const) : ("DOCUMENT" as const),
    byteSize: isImage ? buffer.length : stored.length,
    width,
    height,
    storageKey,
    optimizedKey,
    checksum: checksum(buffer),
  };
}
