export function SeoFields({
  values,
}: {
  values?: {
    seoTitle?: string;
    seoDescription?: string;
    canonicalUrl?: string;
    ogTitle?: string;
    ogDescription?: string;
    noIndex?: boolean;
  };
}) {
  return (
    <fieldset className="stack">
      <legend>SEO</legend>
      <label>SEO title<input name="seoTitle" defaultValue={values?.seoTitle || ""} /></label>
      <label>Meta description<textarea name="seoDescription" defaultValue={values?.seoDescription || ""} /></label>
      <label>Canonical URL<input name="canonicalUrl" defaultValue={values?.canonicalUrl || ""} /></label>
      <label>Open Graph title<input name="ogTitle" defaultValue={values?.ogTitle || ""} /></label>
      <label>Open Graph description<textarea name="ogDescription" defaultValue={values?.ogDescription || ""} /></label>
      <label style={{ gridTemplateColumns: "auto 1fr", alignItems: "center" }}>
        <input type="checkbox" name="noIndex" defaultChecked={values?.noIndex} />
        <span>Discourage indexing</span>
      </label>
    </fieldset>
  );
}
