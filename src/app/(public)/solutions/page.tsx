import { getPublishedSolutions } from "@/lib/queries";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Solutions",
  description: "Purpleclone solutions powered by SajiloFlow.",
  path: "/solutions",
});

export default async function SolutionsPage() {
  const solutions = await getPublishedSolutions();
  return (
    <section className="section">
      <div className="wrap">
        <div className="eyebrow">Solutions</div>
        <h1>Specialized applications, one foundation</h1>
        <p>Every published solution is associated with SajiloFlow.</p>
        <div className="grid">
          {solutions.map((solution) => (
            <article className="card" key={solution.id}>
              {solution.imageMediaId ? <img className="media-thumb" src={`/media/${solution.imageMediaId}?size=thumb`} alt="" /> : null}
              <h2>{solution.name}</h2>
              <p>{solution.shortDescription}</p>
              <p className="muted">{solution.category?.name}</p>
              <a href={`/solutions/${solution.slug}`}>{solution.exploreCtaLabel}</a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
