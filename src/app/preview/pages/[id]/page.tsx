import { notFound, redirect } from "next/navigation";
import { PageSections } from "@/components/site/Blocks";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { getSessionUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function VisitorPreviewFrame({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (!hasPermission(user.permissions, "pages.read")) redirect("/admin");
  const { id } = await params;
  const page = await prisma.page.findUnique({
    where: { id },
    include: { sections: { where: { visible: true }, orderBy: { sortOrder: "asc" } } },
  });
  if (!page) notFound();
  return (
    <>
      <SiteHeader />
      <main>
        <PageSections sections={page.sections} />
      </main>
      <SiteFooter />
    </>
  );
}
