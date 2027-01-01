import { notFound } from "next/navigation";
import { PageSections } from "@/components/site/Blocks";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("pages.read");
  const { id } = await params;
  const page = await prisma.page.findUnique({ where: { id }, include: { sections: { orderBy: { sortOrder: "asc" } } } });
  if (!page) notFound();
  return (
    <div className="stack">
      <p className="notice">Preview of {page.title} ({page.status}). This view is not public.</p>
      <div className="preview-frame"><PageSections sections={page.sections} /></div>
      <div className="preview-frame mobile"><PageSections sections={page.sections} /></div>
    </div>
  );
}
