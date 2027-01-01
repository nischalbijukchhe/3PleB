import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { SeoFields } from "@/components/admin/SeoFields";
import { SectionEditor } from "@/components/admin/SectionEditor";
import { savePage } from "@/app/admin/actions";

export default async function NewPage() {
  await requirePermission("pages.write");
  return (
    <form className="form" action={savePage}>
      <h1>Create page</h1>
      <CsrfField />
      <label>Title<input name="title" required /></label>
      <label>Slug<input name="slug" /></label>
      <label>Template<select name="template" defaultValue="standard"><option>standard</option><option>landing</option></select></label>
      <SectionEditor initial={[{ type: "hero", visible: true, config: { eyebrow: "Purpleclone", title: "New page", text: "", primaryLabel: "Contact", primaryHref: "/contact" } }]} />
      <SeoFields />
      <button className="button" type="submit">Save draft</button>
    </form>
  );
}
