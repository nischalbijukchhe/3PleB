import { ContentStatus, Prisma } from "@prisma/client";
import { prisma } from "./db";

export const PUBLIC_STATUSES: ContentStatus[] = ["PUBLISHED"];

export function publicWhere(now = new Date()): Prisma.PageWhereInput {
  return {
    OR: [
      { status: "PUBLISHED" },
      { status: "SCHEDULED", scheduledAt: { lte: now } },
    ],
    noIndex: false,
  };
}

export async function promoteDueContent() {
  const now = new Date();
  const duePages = await prisma.page.findMany({
    where: { status: "SCHEDULED", scheduledAt: { lte: now } },
    select: { id: true },
  });
  if (duePages.length) {
    await prisma.page.updateMany({
      where: { id: { in: duePages.map((row) => row.id) } },
      data: { status: "PUBLISHED", publishedAt: now },
    });
  }
  await prisma.solution.updateMany({
    where: { status: "SCHEDULED", scheduledAt: { lte: now } },
    data: { status: "PUBLISHED", publishedAt: now },
  });
  await prisma.industry.updateMany({
    where: { status: "SCHEDULED", scheduledAt: { lte: now } },
    data: { status: "PUBLISHED", publishedAt: now },
  });
  await prisma.article.updateMany({
    where: { status: "SCHEDULED", scheduledAt: { lte: now } },
    data: { status: "PUBLISHED", publishedAt: now },
  });
  await prisma.publicationSchedule.updateMany({
    where: { processedAt: null, publishAt: { lte: now } },
    data: { processedAt: now },
  });
}

export function isPublicStatus(status: ContentStatus, scheduledAt: Date | null, now = new Date()) {
  if (status === "PUBLISHED") return true;
  return status === "SCHEDULED" && !!scheduledAt && scheduledAt <= now;
}
