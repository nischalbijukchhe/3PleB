import { notFound } from "next/navigation";
import { PageSections } from "@/components/site/Blocks";
import { getPublishedPage } from "@/lib/queries";
import { buildMetadata } from "@/lib/seo";

const RESERVED = new Set(["company", "platform", "solutions", "industries", "insights", "contact", "admin", "media", "api"]);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPublishedPage(slug);
  return buildMetadata({
    title: page?.seoTitle || page?.title || "Page",
    description: page?.seoDescription || "",
    path: `/${slug}`,
    canonicalUrl: page?.canonicalUrl,
    ogTitle: page?.ogTitle,
    ogDescription: page?.ogDescription,
    ogImageId: page?.ogImageId,
    noIndex: page?.noIndex,
  });
}

export default async function CmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (RESERVED.has(slug)) notFound();
  const page = await getPublishedPage(slug);
  if (!page) notFound();
  return <PageSections sections={page.sections} />;
}
