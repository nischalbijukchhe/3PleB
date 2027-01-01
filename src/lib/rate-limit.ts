import { prisma } from "./db";

export async function rateLimit(key: string, limit: number, windowMs: number) {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);

  const bumped = await prisma.rateLimitBucket.updateMany({
    where: { key, resetAt: { gt: now }, count: { lt: limit } },
    data: { count: { increment: 1 } },
  });
  if (bumped.count === 1) {
    const current = await prisma.rateLimitBucket.findUnique({ where: { key } });
    return { ok: true, remaining: Math.max(0, limit - (current?.count ?? limit)) };
  }

  const existing = await prisma.rateLimitBucket.findUnique({ where: { key } });
  if (existing && existing.resetAt > now && existing.count >= limit) {
    return { ok: false, remaining: 0, retryAt: existing.resetAt };
  }

  await prisma.rateLimitBucket.upsert({
    where: { key },
    update: { count: 1, resetAt },
    create: { key, count: 1, resetAt },
  });
  return { ok: true, remaining: limit - 1 };
}
