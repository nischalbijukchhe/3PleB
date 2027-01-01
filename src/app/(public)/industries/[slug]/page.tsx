import { notFound } from "next/navigation";
import { getPublishedIndustry } from "@/lib/queries";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const industry = await getPublishedIndustry(slug);
  return buildMetadata({
    title: industry?.seoTitle || industry?.name || "Industry",
    description: industry?.seoDescription || industry?.description || "",
    path: `/industries/${slug}`,
    canonicalUrl: industry?.canonicalUrl,
    ogTitle: industry?.ogTitle,
    ogDescription: industry?.ogDescription,
    ogImageId: industry?.ogImageId,
    noIndex: industry?.noIndex,
  });
}

function list(value: unknown) {
  return Array.isArray(value) ? value.map(String) : [];
}

export default async function IndustryDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const industry = await getPublishedIndustry(slug);
  if (!industry) notFound();
  return (
    <section className="section">
      <div className="wrap stack">
        <div className="eyebrow">Industry</div>
        <h1>{industry.name}</h1>
        <p>{industry.description}</p>
        {industry.imageMediaId ? <img className="content-image" src={`/media/${industry.imageMediaId}?size=content`} alt={industry.name} /> : null}
        <div className="grid">
          <article className="card"><h2>Challenges</h2><ul>{list(industry.challenges).map((item) => <li key={item}>{item}</li>)}</ul></article>
          <article className="card"><h2>Use cases</h2><ul>{list(industry.useCases).map((item) => <li key={item}>{item}</li>)}</ul></article>
          <article className="card"><h2>Platform capabilities</h2><ul>{list(industry.platformCapabilities).map((item) => <li key={item}>{item}</li>)}</ul></article>
        </div>
        <article className="card">
          <h2>Applicable solutions</h2>
          <ul>
            {industry.solutions
              .filter((link) => link.solution.status === "PUBLISHED")
              .map((link) => (
                <li key={link.solutionId}>
                  <a href={`/solutions/${link.solution.slug}`}>{link.solution.name}</a>
                </li>
              ))}
          </ul>
        </article>
      </div>
    </section>
  );
}
