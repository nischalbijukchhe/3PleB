import { prisma } from "@/lib/db";
import { getPublishedSolutions } from "@/lib/queries";
import { buildMetadata } from "@/lib/seo";
import { ContactForm } from "@/components/site/ContactForm";

export const metadata = buildMetadata({
  title: "Contact",
  description: "Send an enquiry to Purpleclone.",
  path: "/contact",
});

export default async function ContactPage() {
  const [form, solutions] = await Promise.all([
    prisma.formConfig.findUnique({ where: { key: "contact" } }),
    getPublishedSolutions(),
  ]);
  const types = Array.isArray(form?.enquiryTypes) ? form.enquiryTypes.map(String) : ["General"];
  return (
    <section className="section">
      <div className="wrap" style={{ maxWidth: 720 }}>
        <div className="eyebrow">Contact</div>
        <h1>{form?.title || "Contact Purpleclone"}</h1>
        <p>{form?.intro}</p>
        <ContactForm
          types={types}
          consentLabel={form?.consentLabel || "I agree to be contacted about this enquiry."}
          successMessage={form?.successMessage || "Thank you. Your enquiry has been received."}
          solutions={solutions.map((solution) => ({ id: solution.id, name: solution.name }))}
        />
      </div>
    </section>
  );
}
