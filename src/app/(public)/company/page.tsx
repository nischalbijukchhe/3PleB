import { notFound } from "next/navigation";
import { PageSections } from "@/components/site/Blocks";
import { getPublishedPage } from "@/lib/queries";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const page = await getPublishedPage("company");
  return buildMetadata({
    title: page?.seoTitle || "Company",
    description: page?.seoDescription || "About Purpleclone",
    path: "/company",
    canonicalUrl: page?.canonicalUrl,
    ogTitle: page?.ogTitle,
    ogDescription: page?.ogDescription,
    ogImageId: page?.ogImageId,
    noIndex: page?.noIndex,
  });
}

export default async function CompanyPage() {
  const page = await getPublishedPage("company");
  if (!page) notFound();
  return <PageSections sections={page.sections} />;
}
