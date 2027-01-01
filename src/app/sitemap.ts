import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { promoteDueContent } from "@/lib/publication";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await promoteDueContent();
  const base = siteUrl();
  const published = {
    OR: [{ status: "PUBLISHED" as const }, { status: "SCHEDULED" as const, scheduledAt: { lte: new Date() } }],
    noIndex: false,
  };
  const [pages, solutions, industries, articles] = await Promise.all([
    prisma.page.findMany({ where: published }),
    prisma.solution.findMany({ where: published }),
    prisma.industry.findMany({ where: published }),
    prisma.article.findMany({ where: published }),
  ]);

  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/platform`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/solutions`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/industries`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/insights`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.5 },
  ];

  for (const page of pages) {
    if (page.slug === "home") continue;
    const path = page.systemKey === "company" || page.slug === "company" ? "/company" : `/${page.slug}`;
    if (["/platform", "/solutions", "/industries", "/insights", "/contact"].includes(path)) continue;
    entries.push({ url: `${base}${path}`, lastModified: page.updatedAt });
  }
  for (const solution of solutions) entries.push({ url: `${base}/solutions/${solution.slug}`, lastModified: solution.updatedAt });
  for (const industry of industries) entries.push({ url: `${base}/industries/${industry.slug}`, lastModified: industry.updatedAt });
  for (const article of articles) entries.push({ url: `${base}/insights/${article.slug}`, lastModified: article.updatedAt });
  return entries;
}
