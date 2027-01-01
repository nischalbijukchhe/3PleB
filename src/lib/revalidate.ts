import { revalidatePath, revalidateTag } from "next/cache";

export function refreshPublicContent() {
  revalidateTag("public-content");
  for (const path of ["/", "/company", "/platform", "/solutions", "/industries", "/insights", "/contact", "/sitemap.xml", "/robots.txt"]) {
    revalidatePath(path);
  }
  revalidatePath("/solutions/[slug]", "page");
  revalidatePath("/industries/[slug]", "page");
  revalidatePath("/insights/[slug]", "page");
}
