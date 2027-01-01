import { notFound } from "next/navigation";
import { getPublishedSolution } from "@/lib/queries";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const solution = await getPublishedSolution(slug);
  return buildMetadata({
    title: solution?.seoTitle || solution?.name || "Solution",
    description: solution?.seoDescription || solution?.shortDescription || "",
    path: `/solutions/${slug}`,
    canonicalUrl: solution?.canonicalUrl,
    ogTitle: solution?.ogTitle,
    ogDescription: solution?.ogDescription,
    ogImageId: solution?.ogImageId,
    noIndex: solution?.noIndex,
  });
}

function list(value: unknown) {
  return Array.isArray(value) ? value.map(String) : [];
}

export default async function SolutionDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const solution = await getPublishedSolution(slug);
  if (!solution) notFound();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: solution.name,
    description: solution.shortDescription,
  };
  return (
    <section className="section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="wrap stack">
        <div className="eyebrow">{solution.category?.name || "Solution"}</div>
        <h1>{solution.name}</h1>
        <p>{solution.fullDescription}</p>
        <p className="callout">{solution.sajiloflowEndorsement}</p>
        {solution.imageMediaId ? (
          <img className="content-image" src={`/media/${solution.imageMediaId}?size=content`} alt={solution.name} width={1280} height={720} />
        ) : null}
        <div className="grid">
          <article className="card"><h2>Problems addressed</h2><ul>{list(solution.problems).map((item) => <li key={item}>{item}</li>)}</ul></article>
          <article className="card"><h2>Capabilities</h2><ul>{list(solution.capabilities).map((item) => <li key={item}>{item}</li>)}</ul></article>
          <article className="card"><h2>Features</h2><ul>{list(solution.features).map((item) => <li key={item}>{item}</li>)}</ul></article>
        </div>
        <article className="card">
          <h2>Industries</h2>
          <ul>
            {solution.industries.map((link) => (
              <li key={link.industryId}>
                <a href={`/industries/${link.industry.slug}`}>{link.industry.name}</a>
              </li>
            ))}
          </ul>
        </article>
        <div className="actions">
          <a className="button" href={solution.demoCtaHref || "/contact"}>{solution.demoCtaLabel}</a>
          {solution.externalDomain ? <a className="button secondary" href={solution.externalDomain}>{solution.exploreCtaLabel}</a> : null}
        </div>
      </div>
    </section>
  );
}
