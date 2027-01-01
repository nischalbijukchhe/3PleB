import { notFound } from "next/navigation";
import { PageSections } from "@/components/site/Blocks";
import { getPublishedPage, getPublishedSolutions } from "@/lib/queries";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const page = await getPublishedPage("home");
  return buildMetadata({
    title: page?.seoTitle || "Purpleclone",
    description: page?.seoDescription || "Clone the vision, Power the Future.",
    path: "/",
    canonicalUrl: page?.canonicalUrl,
    ogTitle: page?.ogTitle,
    ogDescription: page?.ogDescription,
    ogImageId: page?.ogImageId,
    noIndex: page?.noIndex,
  });
}

export default async function HomePage() {
  const [page, solutions] = await Promise.all([getPublishedPage("home"), getPublishedSolutions()]);
  if (!page) notFound();
  return (
    <>
      <PageSections sections={page.sections} />
      <section className="section">
        <div className="wrap">
          <h2>Solutions</h2>
          <div className="grid">
            {solutions.map((solution) => (
              <article className="card" key={solution.id}>
                <h3>{solution.name}</h3>
                <p>{solution.shortDescription}</p>
                <p className="muted">{solution.sajiloflowEndorsement}</p>
                <a href={`/solutions/${solution.slug}`}>View solution</a>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
