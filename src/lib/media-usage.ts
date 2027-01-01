import { prisma } from "./db";

const MEDIA_KEYS = new Set(["mediaId", "featuredMediaId", "imageMediaId", "iconMediaId", "ogImageId"]);

export function collectMediaIds(value: unknown, found = new Set<string>()) {
  if (!value) return found;
  if (Array.isArray(value)) {
    for (const item of value) collectMediaIds(item, found);
    return found;
  }
  if (typeof value === "object") {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      if (MEDIA_KEYS.has(key) && typeof child === "string" && child) found.add(child);
      collectMediaIds(child, found);
    }
  }
  return found;
}

export async function mediaReferences(mediaId: string) {
  const [pages, solutions, industries, articles, settings, reusable] = await Promise.all([
    prisma.page.findMany({
      include: { sections: { select: { config: true } } },
    }),
    prisma.solution.findMany({
      select: { id: true, name: true, status: true, iconMediaId: true, imageMediaId: true, ogImageId: true },
    }),
    prisma.industry.findMany({
      select: { id: true, name: true, status: true, imageMediaId: true, ogImageId: true },
    }),
    prisma.article.findMany({
      select: { id: true, title: true, status: true, featuredMediaId: true, ogImageId: true, body: true },
    }),
    prisma.siteSetting.findMany({ where: { value: mediaId } }),
    prisma.reusableBlock.findMany({ select: { id: true, name: true, blocks: true } }),
  ]);

  const pageRefs = pages
    .filter((page) => page.featuredMediaId === mediaId || page.ogImageId === mediaId || page.sections.some((section) => collectMediaIds(section.config).has(mediaId)))
    .map((page) => ({ id: page.id, title: page.title, status: page.status }));
  const solutionRefs = solutions
    .filter((row) => row.iconMediaId === mediaId || row.imageMediaId === mediaId || row.ogImageId === mediaId)
    .map((row) => ({ id: row.id, name: row.name, status: row.status }));
  const industryRefs = industries
    .filter((row) => row.imageMediaId === mediaId || row.ogImageId === mediaId)
    .map((row) => ({ id: row.id, name: row.name, status: row.status }));
  const articleRefs = articles
    .filter((row) => row.featuredMediaId === mediaId || row.ogImageId === mediaId || collectMediaIds(row.body).has(mediaId))
    .map((row) => ({ id: row.id, title: row.title, status: row.status }));
  const reusableRefs = reusable
    .filter((row) => collectMediaIds(row.blocks).has(mediaId))
    .map((row) => ({ id: row.id, name: row.name }));

  return { pages: pageRefs, solutions: solutionRefs, industries: industryRefs, articles: articleRefs, settings, reusable: reusableRefs };
}

export async function assertMediaDeletable(mediaId: string) {
  const refs = await mediaReferences(mediaId);
  const published = [
    ...refs.pages.filter((row) => row.status === "PUBLISHED").map((row) => `page:${row.title}`),
    ...refs.solutions.filter((row) => row.status === "PUBLISHED").map((row) => `solution:${row.name}`),
    ...refs.industries.filter((row) => row.status === "PUBLISHED").map((row) => `industry:${row.name}`),
    ...refs.articles.filter((row) => row.status === "PUBLISHED").map((row) => `article:${row.title}`),
  ];
  if (published.length) {
    throw new Error(`Media is referenced by published content: ${published.join(", ")}`);
  }
  return refs;
}
