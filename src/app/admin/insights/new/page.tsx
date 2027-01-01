import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { redirect } from "next/navigation";

export default async function NewArticlePage() {
  const user = await requireUser();
  if (!user.permissions.includes("articles.write") && !user.permissions.includes("articles.write_own")) redirect("/admin");
  const [categories, media, reusable] = await Promise.all([
    prisma.articleCategory.findMany(),
    prisma.mediaAsset.findMany({ take: 100 }),
    prisma.reusableBlock.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="stack">
      <h1>New article</h1>
      <ArticleForm
        categories={categories}
        media={media.map((item) => ({ id: item.id, name: item.originalName }))}
        reusable={reusable.map((item) => ({ id: item.id, name: item.name, blocks: item.blocks as never }))}
      />
    </div>
  );
}
