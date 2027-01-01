import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { deleteReusableBlock, saveReusableBlock } from "@/app/admin/actions";
import { formatAdminTime } from "@/lib/format";
import { cookies } from "next/headers";
import { CSRF_COOKIE } from "@/lib/auth";
import { ReusableBlockForm } from "@/components/admin/ReusableBlockForm";

export default async function PagesAdmin() {
  await requirePermission("pages.read");
  const [pages, reusable, media] = await Promise.all([
    prisma.page.findMany({ orderBy: { updatedAt: "desc" } }),
    prisma.reusableBlock.findMany({ orderBy: { name: "asc" } }),
    prisma.mediaAsset.findMany({ where: { kind: "IMAGE" }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  const csrf = (await cookies()).get(CSRF_COOKIE)?.value ?? "";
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
              <td>{formatAdminTime(page.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <section className="stack">
        <h2>Reusable content blocks</h2>
        <p>Saved blocks can be inserted into page and article editors. Editors choose from these blocks. They cannot paste HTML or scripts.</p>
        {reusable.map((item) => (
          <form className="form card" action={saveReusableBlock} key={item.id}>
            <CsrfField />
            <input type="hidden" name="id" value={item.id} />
            <label>Name<input name="name" defaultValue={item.name} required /></label>
            <label>Blocks JSON is managed by the editor. Current block count: {Array.isArray(item.blocks) ? item.blocks.length : 0}</label>
            <input type="hidden" name="blocks" value={JSON.stringify(item.blocks)} />
            <button className="button secondary" type="submit">Rename block</button>
            <button className="button secondary" formAction={deleteReusableBlock} type="submit">Remove block</button>
          </form>
        ))}
        <ReusableBlockForm
          csrf={csrf}
          action={saveReusableBlock}
          media={media.map((item) => ({ id: item.id, name: item.originalName }))}
        />
      </section>
    </div>
  );
}
