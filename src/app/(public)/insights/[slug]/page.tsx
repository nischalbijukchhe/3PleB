import { notFound } from "next/navigation";
import { Blocks } from "@/components/site/Blocks";
import { prisma } from "@/lib/db";
import { promoteDueContent } from "@/lib/publication";
import { buildMetadata } from "@/lib/seo";

async function getArticle(slug: string) {
  await promoteDueContent();
  return prisma.article.findFirst({
    where: {
      slug,
      OR: [{ status: "PUBLISHED" }, { status: "SCHEDULED", scheduledAt: { lte: new Date() } }],
    },
    include: { category: true, tags: { include: { tag: true } } },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticle(slug);
  return buildMetadata({
    title: article?.seoTitle || article?.title || "Insight",
    description: article?.seoDescription || article?.excerpt || "",
    path: `/insights/${slug}`,
    canonicalUrl: article?.canonicalUrl,
    ogTitle: article?.ogTitle,
    ogDescription: article?.ogDescription,
    ogImageId: article?.ogImageId || article?.featuredMediaId,
    noIndex: article?.noIndex,
  });
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();
  return (
    <article className="section">
      <div className="wrap stack">
        <div className="eyebrow">{article.category?.name || article.contentType}</div>
        <h1>{article.title}</h1>
        <p className="muted">{article.authorName}{article.publishedAt ? ` · ${article.publishedAt.toISOString().slice(0, 10)}` : ""}</p>
        {article.featuredMediaId ? <img className="content-image" src={`/media/${article.featuredMediaId}?size=content`} alt="" /> : null}
        <p>{article.excerpt}</p>
        <Blocks blocks={article.body} />
        <p>{article.tags.map((link) => link.tag.name).join(", ")}</p>
      </div>
    </article>
  );
}
