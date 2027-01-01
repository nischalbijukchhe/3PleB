import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { SeoFields } from "@/components/admin/SeoFields";
import { deletePlatformCapability, deletePlatformFaq, publishPlatform, savePlatform, savePlatformCapability, savePlatformFaq } from "@/app/admin/actions";

export default async function PlatformAdmin() {
  await requirePermission("dashboard.read");
  const profile = await prisma.platformProfile.findFirst({ include: { capabilities: true, faqs: true } });
  if (!profile) return <p>Platform content has not been seeded.</p>;
  return (
    <div className="stack">
      <h1>SajiloFlow platform</h1>
      <p>Keep the positioning THE FOUNDATION OF CERTAINTY. Orchestrate agents, people, and systems.</p>
      <form className="form" action={savePlatform}>
        <CsrfField />
        <label>Introduction<textarea name="introduction" defaultValue={profile.introduction} /></label>
        <label>Positioning<input name="positioning" defaultValue={profile.positioning} /></label>
        <label>Orchestration line<input name="orchestration" defaultValue={profile.orchestration} /></label>
        <label>Agents<textarea name="agentsContent" defaultValue={profile.agentsContent} /></label>
        <label>People<textarea name="peopleContent" defaultValue={profile.peopleContent} /></label>
        <label>Systems<textarea name="systemsContent" defaultValue={profile.systemsContent} /></label>
        <label>Deterministic execution<textarea name="deterministicExecution" defaultValue={profile.deterministicExecution} /></label>
        <label>Rules and policies<textarea name="rulesAndPolicies" defaultValue={profile.rulesAndPolicies} /></label>
        <label>Governance and control<textarea name="governance" defaultValue={profile.governance} /></label>
        <label>Integrations<textarea name="integrations" defaultValue={profile.integrations} /></label>
        <label>Demo CTA label<input name="demoCtaLabel" defaultValue={profile.demoCtaLabel} /></label>
        <label>Demo CTA destination<input name="demoCtaHref" defaultValue={profile.demoCtaHref} /></label>
        <SeoFields values={profile} />
        <button className="button" type="submit">Save platform content</button>
      </form>
      <form action={publishPlatform}>
        <CsrfField />
        <button className="button" type="submit">Publish platform</button>
      </form>
      <section className="stack">
        <h2>Capabilities</h2>
        {profile.capabilities.map((item) => (
          <form className="form card" action={savePlatformCapability} key={item.id}>
            <CsrfField />
            <input type="hidden" name="id" value={item.id} />
            <label>Group<input name="groupKey" defaultValue={item.groupKey} /></label>
            <label>Title<input name="title" defaultValue={item.title} required /></label>
            <label>Description<textarea name="body" defaultValue={item.body} /></label>
            <label>Order<input name="sortOrder" type="number" defaultValue={item.sortOrder} /></label>
            <button className="button secondary" type="submit">Save capability</button>
            <button className="button secondary" formAction={deletePlatformCapability} type="submit">Remove capability</button>
          </form>
        ))}
        <form className="form card" action={savePlatformCapability}>
          <h3>Add capability</h3>
          <CsrfField />
          <label>Group<input name="groupKey" defaultValue="general" /></label>
          <label>Title<input name="title" required /></label>
          <label>Description<textarea name="body" /></label>
          <label>Order<input name="sortOrder" type="number" defaultValue={profile.capabilities.length} /></label>
          <button className="button" type="submit">Add capability</button>
        </form>
      </section>
      <section className="stack">
        <h2>FAQs</h2>
        {profile.faqs.map((item) => (
          <form className="form card" action={savePlatformFaq} key={item.id}>
            <CsrfField />
            <input type="hidden" name="id" value={item.id} />
            <label>Question<input name="question" defaultValue={item.question} required /></label>
            <label>Answer<textarea name="answer" defaultValue={item.answer} required /></label>
            <label>Order<input name="sortOrder" type="number" defaultValue={item.sortOrder} /></label>
            <button className="button secondary" type="submit">Save FAQ</button>
            <button className="button secondary" formAction={deletePlatformFaq} type="submit">Remove FAQ</button>
          </form>
        ))}
        <form className="form card" action={savePlatformFaq}>
          <h3>Add FAQ</h3>
          <CsrfField />
          <label>Question<input name="question" required /></label>
          <label>Answer<textarea name="answer" required /></label>
          <label>Order<input name="sortOrder" type="number" defaultValue={profile.faqs.length} /></label>
          <button className="button" type="submit">Add FAQ</button>
        </form>
      </section>
    </div>
  );
}
