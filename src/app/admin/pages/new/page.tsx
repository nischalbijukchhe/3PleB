import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { SeoFields } from "@/components/admin/SeoFields";
import { SectionEditor } from "@/components/admin/SectionEditor";
import { savePage } from "@/app/admin/actions";
import type { ContentBlock } from "@/lib/blocks";

export default async function NewPage() {
  await requirePermission("pages.write");
  const [media, reusable] = await Promise.all([
    prisma.mediaAsset.findMany({ where: { kind: "IMAGE" }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.reusableBlock.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <form className="page-editor" action={savePage}>
      <h1>Create page</h1>
      <p>Add sections, check the preview, then save a draft. Typography, colors, and buttons stay on the Purpleclone brand.</p>
      <CsrfField />
      <section className="card stack">
        <h2>Page details</h2>
        <label>Title<input name="title" required /></label>
        <label>Web address<input name="slug" /></label>
        <label>Page style<select name="template" defaultValue="standard"><option value="standard">Standard</option><option value="landing">Landing</option></select></label>
      </section>
      <SectionEditor
        initial={[{ type: "hero", visible: true, config: { eyebrow: "Purpleclone", title: "New page", text: "", primaryLabel: "Contact", primaryHref: "/contact" } }]}
        media={media.map((item) => ({ id: item.id, name: item.originalName }))}
        reusable={reusable.map((item) => ({ id: item.id, name: item.name, blocks: item.blocks as ContentBlock[] }))}
      />
      <section className="card stack">
        <h2>Search and sharing</h2>
        <p className="muted">Optional. Leave these blank to use the page title and first paragraph.</p>
        <SeoFields />
      </section>
      <button className="button" type="submit">Save draft</button>
    </form>
  );
}
