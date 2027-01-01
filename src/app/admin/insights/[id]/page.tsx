import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { changeArticleStatus } from "@/app/admin/actions";
import { StatusOptions } from "@/components/admin/StatusOptions";

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("articles.read");
  const { id } = await params;
  const article = await prisma.article.findUnique({ where: { id }, include: { tags: { include: { tag: true } } } });
  if (!article) notFound();
  const [categories, media] = await Promise.all([prisma.articleCategory.findMany(), prisma.mediaAsset.findMany({ take: 100 })]);
  return (
    <div className="stack">
      <h1>{article.title}</h1>
      <p>Status: {article.status}</p>
      <ArticleForm article={article} categories={categories} media={media.map((item) => ({ id: item.id, name: item.originalName }))} />
      <form className="toolbar" action={changeArticleStatus}>
        <CsrfField />
        <input type="hidden" name="id" value={article.id} />
        <StatusOptions current={article.status} user={user} publishPermission="articles.publish" />
        <button className="button" type="submit">Update status</button>
      </form>
    </div>
  );
}
