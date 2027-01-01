import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { SeoFields } from "@/components/admin/SeoFields";
import { SectionEditor } from "@/components/admin/SectionEditor";
import { changePageStatus, deletePage, duplicatePage, restoreRevision, savePage } from "@/app/admin/actions";
import { StatusOptions } from "@/components/admin/StatusOptions";
import { formatAdminTime } from "@/lib/format";
import type { ContentBlock } from "@/lib/blocks";

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("pages.read");
  const { id } = await params;
  const page = await prisma.page.findUnique({ where: { id }, include: { sections: { orderBy: { sortOrder: "asc" } } } });
  if (!page) notFound();
  const revisions = await prisma.contentRevision.findMany({ where: { entityType: "page", entityId: id }, orderBy: { createdAt: "desc" }, take: 8 });
  const [media, reusable] = await Promise.all([
    prisma.mediaAsset.findMany({ where: { kind: "IMAGE" }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.reusableBlock.findMany({ orderBy: { name: "asc" } }),
  ]);
  const canWrite = user.permissions.includes("pages.write");
  return (
    <div className="stack">
      <div className="admin-top">
        <h1>{page.title}</h1>
        <p>Status: {page.status}</p>
        <a className="button secondary" href={`/admin/preview/pages/${page.id}`}>Preview</a>
      </div>
      {canWrite ? (
        <form className="form" action={savePage}>
          <CsrfField />
          <input type="hidden" name="id" value={page.id} />
          <label>Title<input name="title" defaultValue={page.title} required /></label>
          <label>Slug<input name="slug" defaultValue={page.slug} required /></label>
          <label>Template<input name="template" defaultValue={page.template} /></label>
          <label>Schedule publication<input type="datetime-local" name="scheduledAt" defaultValue={page.scheduledAt ? page.scheduledAt.toISOString().slice(0, 16) : ""} /></label>
          <SectionEditor
            initial={page.sections.map((section) => ({ type: section.type, visible: section.visible, config: section.config as Record<string, unknown> }))}
            media={media.map((item) => ({ id: item.id, name: item.originalName }))}
            reusable={reusable.map((item) => ({ id: item.id, name: item.name, blocks: item.blocks as ContentBlock[] }))}
          />
          <SeoFields values={page} />
          <button className="button" type="submit">Save</button>
        </form>
      ) : null}
      <form className="toolbar" action={changePageStatus}>
        <CsrfField />
        <input type="hidden" name="id" value={page.id} />
        <StatusOptions current={page.status} user={user} publishPermission="pages.publish" />
        <button className="button" type="submit">Update status</button>
      </form>
      {canWrite ? (
        <div className="toolbar">
          <form action={duplicatePage}><CsrfField /><input type="hidden" name="id" value={page.id} /><button className="button secondary" type="submit">Duplicate</button></form>
          {!page.systemKey ? <form action={deletePage}><CsrfField /><input type="hidden" name="id" value={page.id} /><button className="button secondary" type="submit">Delete</button></form> : <p>System pages cannot be deleted.</p>}
        </div>
      ) : null}
      <section className="card">
        <h2>Revision history</h2>
        <ul>
          {revisions.map((revision) => (
            <li key={revision.id}>
              {formatAdminTime(revision.createdAt)} · {revision.note || "Saved"}
              {canWrite ? (
                <form action={restoreRevision} style={{ display: "inline" }}>
                  <CsrfField />
                  <input type="hidden" name="id" value={revision.id} />
                  <button className="button secondary" type="submit">Restore</button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
