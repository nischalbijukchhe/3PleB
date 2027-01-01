import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export default async function PagesAdmin() {
  await requirePermission("pages.read");
  const pages = await prisma.page.findMany({ orderBy: { updatedAt: "desc" } });
  return (
    <div className="stack">
      <div className="admin-top"><h1>Pages</h1><a className="button" href="/admin/pages/new">Create Page</a></div>
      <table className="table">
        <thead><tr><th>Title</th><th>Slug</th><th>Status</th><th>Updated</th></tr></thead>
        <tbody>
          {pages.map((page) => (
            <tr key={page.id}>
              <td><a href={`/admin/pages/${page.id}`}>{page.title}</a></td>
              <td>{page.slug}</td>
              <td><span className="badge">{page.status}</span></td>
              <td>{page.updatedAt.toISOString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
