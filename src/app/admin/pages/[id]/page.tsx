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
        <div>
          <h1>{page.title}</h1>
          <p>Status: {page.status}. Edit sections on the left. The layout preview on the right uses Purpleclone typography, colors, and buttons. Use Desktop preview or Mobile preview to open the page as visitors see it.</p>
        </div>
        <div className="toolbar">
          <a className="button secondary" href={`/preview/view/${page.id}?view=desktop`}>Desktop preview</a>
          <a className="button secondary" href={`/preview/view/${page.id}?view=mobile`}>Mobile preview</a>
        </div>
      </div>
      {canWrite ? (
        <form className="page-editor" action={savePage}>
          <CsrfField />
          <input type="hidden" name="id" value={page.id} />
          <section className="card stack">
            <h2>Page details</h2>
            <label>Title<input name="title" defaultValue={page.title} required /></label>
            <label>Web address<input name="slug" defaultValue={page.slug} required /></label>
            <label>Page style
              <select name="template" defaultValue={page.template}>
                <option value="standard">Standard</option>
                <option value="landing">Landing</option>
              </select>
            </label>
            <label>Schedule publication<input type="datetime-local" name="scheduledAt" defaultValue={page.scheduledAt ? page.scheduledAt.toISOString().slice(0, 16) : ""} /></label>
          </section>
          <SectionEditor
            initial={page.sections.map((section) => ({ type: section.type, visible: section.visible, config: section.config as Record<string, unknown> }))}
            media={media.map((item) => ({ id: item.id, name: item.originalName }))}
            reusable={reusable.map((item) => ({ id: item.id, name: item.name, blocks: item.blocks as ContentBlock[] }))}
          />
          <section className="card stack">
            <h2>Search and sharing</h2>
            <p className="muted">Optional. Leave these blank to use the page title and first paragraph.</p>
            <SeoFields values={page} />
          </section>
          <button className="button" type="submit">Save page</button>
        </form>
      ) : null}
      <section className="card stack">
        <h2>Publishing</h2>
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
      </section>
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
