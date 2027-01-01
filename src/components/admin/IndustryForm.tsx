import { CsrfField } from "./CsrfField";
import { SeoFields } from "./SeoFields";
import { saveIndustry } from "@/app/admin/actions";

export async function IndustryForm({
  industry,
  solutions,
  media,
}: {
  industry?: {
    id: string;
    name: string;
    slug: string;
    description: string;
    challenges: unknown;
    useCases: unknown;
    platformCapabilities: unknown;
    imageMediaId: string | null;
    seoTitle: string;
    seoDescription: string;
    canonicalUrl: string;
    ogTitle: string;
    ogDescription: string;
    noIndex: boolean;
    solutions: { solutionId: string }[];
  };
  solutions: { id: string; name: string }[];
  media: { id: string; name: string }[];
}) {
  const selected = new Set(industry?.solutions.map((row) => row.solutionId));
  const lines = (value: unknown) => (Array.isArray(value) ? value.map(String).join("\n") : "");
  return (
    <form className="form" action={saveIndustry}>
      <CsrfField />
      {industry ? <input type="hidden" name="id" value={industry.id} /> : null}
      <label>Name<input name="name" required defaultValue={industry?.name || ""} /></label>
      <label>Slug<input name="slug" defaultValue={industry?.slug || ""} /></label>
      <label>Description<textarea name="description" required defaultValue={industry?.description || ""} /></label>
      <label>Challenges, one per line<textarea name="challenges" defaultValue={lines(industry?.challenges)} /></label>
      <label>Business use cases, one per line<textarea name="useCases" defaultValue={lines(industry?.useCases)} /></label>
      <label>Platform capabilities, one per line<textarea name="platformCapabilities" defaultValue={lines(industry?.platformCapabilities)} /></label>
      <label>Image
        <select name="imageMediaId" defaultValue={industry?.imageMediaId || ""}>
          <option value="">None</option>
          {media.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <fieldset>
        <legend>Applicable solutions</legend>
        {solutions.map((solution) => (
          <label key={solution.id} style={{ gridTemplateColumns: "auto 1fr", alignItems: "center" }}>
            <input type="checkbox" name="solutionIds" value={solution.id} defaultChecked={selected.has(solution.id)} />
            <span>{solution.name}</span>
          </label>
        ))}
      </fieldset>
      <SeoFields values={industry} />
      <button className="button" type="submit">Save industry</button>
    </form>
  );
}
