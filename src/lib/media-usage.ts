import { prisma } from "./db";

export async function mediaReferences(mediaId: string) {
  const [pages, solutions, industries, articles, settings] = await Promise.all([
    prisma.page.findMany({
      where: { OR: [{ featuredMediaId: mediaId }, { ogImageId: mediaId }] },
      select: { id: true, title: true, status: true },
    }),
    prisma.solution.findMany({
      where: { OR: [{ iconMediaId: mediaId }, { imageMediaId: mediaId }, { ogImageId: mediaId }] },
      select: { id: true, name: true, status: true },
    }),
    prisma.industry.findMany({
      where: { OR: [{ imageMediaId: mediaId }, { ogImageId: mediaId }] },
      select: { id: true, name: true, status: true },
    }),
    prisma.article.findMany({
      where: { OR: [{ featuredMediaId: mediaId }, { ogImageId: mediaId }] },
      select: { id: true, title: true, status: true },
    }),
    prisma.siteSetting.findMany({ where: { value: mediaId } }),
  ]);
  return { pages, solutions, industries, articles, settings };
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
