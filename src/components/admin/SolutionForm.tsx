import { CsrfField } from "./CsrfField";
import { SeoFields } from "./SeoFields";
import { saveSolution } from "@/app/admin/actions";

type Option = { id: string; name: string };

export async function SolutionForm({
  solution,
  categories,
  industries,
  media,
}: {
  solution?: {
    id: string;
    name: string;
    slug: string;
    categoryId: string | null;
    shortDescription: string;
    fullDescription: string;
    problems: unknown;
    capabilities: unknown;
    features: unknown;
    targetCustomers: unknown;
    externalDomain: string;
    exploreCtaLabel: string;
    exploreCtaHref: string;
    demoCtaLabel: string;
    demoCtaHref: string;
    sajiloflowEndorsement: string;
    iconMediaId: string | null;
    imageMediaId: string | null;
    seoTitle: string;
    seoDescription: string;
    canonicalUrl: string;
    ogTitle: string;
    ogDescription: string;
    noIndex: boolean;
    industries: { industryId: string }[];
  };
  categories: Option[];
  industries: Option[];
  media: Option[];
}) {
  const selected = new Set(solution?.industries.map((row) => row.industryId));
  const lines = (value: unknown) => (Array.isArray(value) ? value.map(String).join("\n") : "");
  return (
    <form className="form" action={saveSolution}>
      <CsrfField />
      {solution ? <input type="hidden" name="id" value={solution.id} /> : null}
      <label>Name<input name="name" required defaultValue={solution?.name || ""} /></label>
      <label>Slug<input name="slug" defaultValue={solution?.slug || ""} /></label>
      <label>Category
        <select name="categoryId" defaultValue={solution?.categoryId || ""}>
          <option value="">None</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </label>
      <label>Short description<textarea name="shortDescription" required defaultValue={solution?.shortDescription || ""} /></label>
      <label>Full description<textarea name="fullDescription" required defaultValue={solution?.fullDescription || ""} /></label>
      <label>Business problems, one per line<textarea name="problems" defaultValue={lines(solution?.problems)} /></label>
      <label>Key capabilities, one per line<textarea name="capabilities" defaultValue={lines(solution?.capabilities)} /></label>
      <label>Features, one per line<textarea name="features" defaultValue={lines(solution?.features)} /></label>
      <label>Target customers, one per line<textarea name="targetCustomers" defaultValue={lines(solution?.targetCustomers)} /></label>
      <label>External domain<input name="externalDomain" defaultValue={solution?.externalDomain || ""} /></label>
      <label>Explore CTA label<input name="exploreCtaLabel" defaultValue={solution?.exploreCtaLabel || "Explore"} /></label>
      <label>Explore CTA destination<input name="exploreCtaHref" defaultValue={solution?.exploreCtaHref || ""} /></label>
      <label>Demo CTA label<input name="demoCtaLabel" defaultValue={solution?.demoCtaLabel || "Request a demo"} /></label>
      <label>Demo CTA destination<input name="demoCtaHref" defaultValue={solution?.demoCtaHref || "/contact"} /></label>
      <label>SajiloFlow endorsement<input name="sajiloflowEndorsement" defaultValue={solution?.sajiloflowEndorsement || "Powered by SajiloFlow. THE FOUNDATION OF CERTAINTY."} /></label>
      <label>Icon or logo
        <select name="iconMediaId" defaultValue={solution?.iconMediaId || ""}>
          <option value="">None</option>
          {media.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label>Product image
        <select name="imageMediaId" defaultValue={solution?.imageMediaId || ""}>
          <option value="">None</option>
          {media.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <fieldset>
        <legend>Related industries</legend>
        {industries.map((industry) => (
          <label key={industry.id} style={{ gridTemplateColumns: "auto 1fr", alignItems: "center" }}>
            <input type="checkbox" name="industryIds" value={industry.id} defaultChecked={selected.has(industry.id)} />
            <span>{industry.name}</span>
          </label>
        ))}
      </fieldset>
      <SeoFields values={solution} />
      <button className="button" type="submit">Save solution</button>
    </form>
  );
}
