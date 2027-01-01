import { prisma } from "@/lib/db";
import { promoteDueContent } from "@/lib/publication";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Insights",
  description: "Purpleclone articles, announcements, and technology insights.",
  path: "/insights",
});

const PAGE_SIZE = 6;

export default async function InsightsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; tag?: string; page?: string }>;
}) {
  await promoteDueContent();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page || 1));
  const where = {
    OR: [{ status: "PUBLISHED" as const }, { status: "SCHEDULED" as const, scheduledAt: { lte: new Date() } }],
    ...(params.q
      ? { AND: [{ OR: [{ title: { contains: params.q, mode: "insensitive" as const } }, { excerpt: { contains: params.q, mode: "insensitive" as const } }] }] }
      : {}),
    ...(params.category ? { category: { slug: params.category } } : {}),
    ...(params.tag ? { tags: { some: { tag: { slug: params.tag } } } } : {}),
  };
  const [articles, total, categories, tags] = await Promise.all([
    prisma.article.findMany({
      where,
      include: { category: true, tags: { include: { tag: true } } },
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.article.count({ where }),
    prisma.articleCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.articleTag.findMany({ orderBy: { name: "asc" } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return (
    <section className="section">
      <div className="wrap stack">
        <div className="eyebrow">Insights</div>
        <h1>Articles and announcements</h1>
        <form className="toolbar" method="get">
          <input name="q" placeholder="Search insights" defaultValue={params.q || ""} />
          <select name="category" defaultValue={params.category || ""}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>{category.name}</option>
            ))}
          </select>
          <select name="tag" defaultValue={params.tag || ""}>
            <option value="">All tags</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.slug}>{tag.name}</option>
            ))}
          </select>
          <button className="button" type="submit">Filter</button>
        </form>
        <div className="grid">
          {articles.map((article) => (
            <article className="card" key={article.id}>
              <p className="muted">{article.category?.name} · {article.contentType}</p>
              <h2>{article.title}</h2>
              <p>{article.excerpt}</p>
              <a href={`/insights/${article.slug}`}>Read</a>
            </article>
          ))}
        </div>
        <p>Page {page} of {pages}</p>
        <div className="toolbar">
          {page > 1 ? <a href={`/insights?page=${page - 1}`}>Previous</a> : null}
          {page < pages ? <a href={`/insights?page=${page + 1}`}>Next</a> : null}
        </div>
      </div>
    </section>
  );
}
