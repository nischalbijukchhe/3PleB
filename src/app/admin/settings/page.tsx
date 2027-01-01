import { requirePermission } from "@/lib/auth";
import { getSettings } from "@/lib/queries";
import { CsrfField } from "@/components/admin/CsrfField";
import { saveSettings } from "@/app/admin/actions";
import { redirect } from "next/navigation";

export default async function SettingsAdmin() {
  try {
    await requirePermission("settings.manage");
  } catch {
    redirect("/admin");
  }
  const settings = await getSettings();
  return (
    <form className="form" action={saveSettings}>
      <h1>Settings</h1>
      <CsrfField />
      <label>Site name<input name="siteName" defaultValue={settings.siteName || ""} /></label>
      <label>Tagline<input name="tagline" defaultValue={settings.tagline || ""} /></label>
      <label>Contact email<input name="contactEmail" defaultValue={settings.contactEmail || ""} /></label>
      <label>Footer note<textarea name="footerNote" defaultValue={settings.footerNote || ""} /></label>
      <button className="button" type="submit">Save settings</button>
    </form>
  );
}
