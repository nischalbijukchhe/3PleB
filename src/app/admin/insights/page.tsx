import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { createArticleCategory } from "@/app/admin/actions";

export default async function InsightsAdmin() {
  await requirePermission("articles.read");
  const articles = await prisma.article.findMany({ include: { category: true }, orderBy: { updatedAt: "desc" } });
  return (
    <div className="stack">
      <div className="admin-top"><h1>Insights</h1><a className="button" href="/admin/insights/new">New article</a></div>
      <table className="table">
        <thead><tr><th>Title</th><th>Type</th><th>Status</th></tr></thead>
        <tbody>
          {articles.map((article) => (
            <tr key={article.id}>
              <td><a href={`/admin/insights/${article.id}`}>{article.title}</a></td>
              <td>{article.contentType}</td>
              <td>{article.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <form className="form card" action={createArticleCategory}>
        <h2>Add category</h2>
        <CsrfField />
        <label>Name<input name="name" required /></label>
        <button className="button secondary" type="submit">Save category</button>
      </form>
    </div>
  );
}
