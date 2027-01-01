import type { Metadata } from "next";

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function buildMetadata(input: {
  title: string;
  description: string;
  path: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImageId?: string | null;
  noIndex?: boolean;
}): Metadata {
  const canonical = input.canonicalUrl || `${siteUrl()}${input.path}`;
  const image = input.ogImageId ? `${siteUrl()}/media/${input.ogImageId}` : undefined;
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical },
    robots: input.noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title: input.ogTitle || input.title,
      description: input.ogDescription || input.description,
      url: canonical,
      images: image ? [{ url: image }] : undefined,
    },
  };
}
