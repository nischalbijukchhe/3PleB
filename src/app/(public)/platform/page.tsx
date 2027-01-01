import { notFound } from "next/navigation";
import { getPublishedPlatform } from "@/lib/queries";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const platform = await getPublishedPlatform();
  return buildMetadata({
    title: platform?.seoTitle || "SajiloFlow",
    description: platform?.seoDescription || "Orchestrate agents, people, and systems.",
    path: "/platform",
    canonicalUrl: platform?.canonicalUrl,
    ogTitle: platform?.ogTitle,
    ogDescription: platform?.ogDescription,
    ogImageId: platform?.ogImageId,
    noIndex: platform?.noIndex,
  });
}

export default async function PlatformPage() {
  const platform = await getPublishedPlatform();
  if (!platform) notFound();
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="eyebrow">SajiloFlow</div>
          <h1>{platform.positioning}</h1>
          <p>{platform.orchestration}</p>
          <p>{platform.introduction}</p>
          <div className="actions">
            <a className="button" href={platform.demoCtaHref}>
              {platform.demoCtaLabel}
            </a>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="wrap grid">
          {platform.capabilities.map((item) => (
            <article className="card" key={item.id}>
              <h2>{item.title}</h2>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="section">
        <div className="wrap stack">
          <article className="card"><h2>Agents</h2><p>{platform.agentsContent}</p></article>
          <article className="card"><h2>People</h2><p>{platform.peopleContent}</p></article>
          <article className="card"><h2>Systems</h2><p>{platform.systemsContent}</p></article>
          <article className="card"><h2>Deterministic execution</h2><p>{platform.deterministicExecution}</p></article>
          <article className="card"><h2>Rules and policies</h2><p>{platform.rulesAndPolicies}</p></article>
          <article className="card"><h2>Governance and control</h2><p>{platform.governance}</p></article>
          <article className="card"><h2>Integrations</h2><p>{platform.integrations}</p></article>
        </div>
      </section>
      <section className="section">
        <div className="wrap stack">
          <h2>Platform questions</h2>
          {platform.faqs.map((faq) => (
            <article className="card" key={faq.id}>
              <h3>{faq.question}</h3>
              <p>{faq.answer}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
