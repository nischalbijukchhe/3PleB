import { prisma } from "./db";
import { promoteDueContent } from "./publication";

export async function getSettings() {
  const rows = await prisma.siteSetting.findMany();
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

export async function getMenu(key: string) {
  const menu = await prisma.navigationMenu.findUnique({
    where: { key },
    include: {
      items: {
        where: { visible: true, parentId: null },
        orderBy: { sortOrder: "asc" },
        include: { children: { where: { visible: true }, orderBy: { sortOrder: "asc" } } },
      },
    },
  });
  return menu?.items ?? [];
}

export async function getPublishedPage(slug: string) {
  await promoteDueContent();
  return prisma.page.findFirst({
    where: {
      slug,
      OR: [{ status: "PUBLISHED" }, { status: "SCHEDULED", scheduledAt: { lte: new Date() } }],
    },
    include: { sections: { where: { visible: true }, orderBy: { sortOrder: "asc" } } },
  });
}

export async function getPublishedSolutions() {
  await promoteDueContent();
  return prisma.solution.findMany({
    where: { OR: [{ status: "PUBLISHED" }, { status: "SCHEDULED", scheduledAt: { lte: new Date() } }] },
    include: { category: true, industries: { include: { industry: true } } },
    orderBy: { name: "asc" },
  });
}

export async function getPublishedSolution(slug: string) {
  await promoteDueContent();
  return prisma.solution.findFirst({
    where: {
      slug,
      OR: [{ status: "PUBLISHED" }, { status: "SCHEDULED", scheduledAt: { lte: new Date() } }],
    },
    include: { category: true, industries: { include: { industry: true } } },
  });
}

export async function getPublishedIndustries() {
  await promoteDueContent();
  return prisma.industry.findMany({
    where: { OR: [{ status: "PUBLISHED" }, { status: "SCHEDULED", scheduledAt: { lte: new Date() } }] },
    include: { solutions: { include: { solution: true } } },
    orderBy: { name: "asc" },
  });
}

export async function getPublishedIndustry(slug: string) {
  await promoteDueContent();
  return prisma.industry.findFirst({
    where: {
      slug,
      OR: [{ status: "PUBLISHED" }, { status: "SCHEDULED", scheduledAt: { lte: new Date() } }],
    },
    include: { solutions: { include: { solution: true } } },
  });
}

export async function getPublishedPlatform() {
  const profile = await prisma.platformProfile.findFirst({
    include: {
      capabilities: { orderBy: { sortOrder: "asc" } },
      faqs: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!profile || profile.status !== "PUBLISHED") return null;
  return profile;
}
