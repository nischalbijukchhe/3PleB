import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { saveFormConfig } from "@/app/admin/actions";

export default async function FormsAdmin() {
  await requirePermission("forms.write");
  const form = await prisma.formConfig.findUnique({ where: { key: "contact" } });
  const types = Array.isArray(form?.enquiryTypes) ? form.enquiryTypes.map(String).join("\n") : "";
  return (
    <form className="form" action={saveFormConfig}>
      <h1>Contact form</h1>
      <CsrfField />
      <label>Title<input name="title" defaultValue={form?.title || ""} /></label>
      <label>Introduction<textarea name="intro" defaultValue={form?.intro || ""} /></label>
      <label>Consent label<textarea name="consentLabel" defaultValue={form?.consentLabel || ""} /></label>
      <label>Enquiry types, one per line<textarea name="enquiryTypes" defaultValue={types} /></label>
      <label>Success message<input name="successMessage" defaultValue={form?.successMessage || ""} /></label>
      <button className="button" type="submit">Save form</button>
    </form>
  );
}
