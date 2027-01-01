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
    <form className="form" action={savePage}>
      <h1>Create page</h1>
      <CsrfField />
      <label>Title<input name="title" required /></label>
      <label>Slug<input name="slug" /></label>
      <label>Template<select name="template" defaultValue="standard"><option>standard</option><option>landing</option></select></label>
      <SectionEditor
        initial={[{ type: "hero", visible: true, config: { eyebrow: "Purpleclone", title: "New page", text: "", primaryLabel: "Contact", primaryHref: "/contact" } }]}
        media={media.map((item) => ({ id: item.id, name: item.originalName }))}
        reusable={reusable.map((item) => ({ id: item.id, name: item.name, blocks: item.blocks as ContentBlock[] }))}
      />
      <SeoFields />
      <button className="button" type="submit">Save draft</button>
    </form>
  );
}
