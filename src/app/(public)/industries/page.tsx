import { getPublishedIndustries } from "@/lib/queries";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Industries",
  description: "Industries and verticals served by Purpleclone solutions.",
  path: "/industries",
});

export default async function IndustriesPage() {
  const industries = await getPublishedIndustries();
  return (
    <section className="section">
      <div className="wrap">
        <div className="eyebrow">Industries</div>
        <h1>Industries and verticals</h1>
        <div className="grid">
          {industries.map((industry) => (
            <article className="card" key={industry.id}>
              <h2>{industry.name}</h2>
              <p>{industry.description}</p>
              <a href={`/industries/${industry.slug}`}>View industry</a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
