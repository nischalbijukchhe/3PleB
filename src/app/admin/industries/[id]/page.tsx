import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { IndustryForm } from "@/components/admin/IndustryForm";
import { changeIndustryStatus } from "@/app/admin/actions";
import { StatusOptions } from "@/components/admin/StatusOptions";

export default async function EditIndustryPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("industries.read");
  const { id } = await params;
  const industry = await prisma.industry.findUnique({ where: { id }, include: { solutions: true } });
  if (!industry) notFound();
  const [solutions, media] = await Promise.all([
    prisma.solution.findMany({ orderBy: { name: "asc" } }),
    prisma.mediaAsset.findMany({ take: 100, orderBy: { createdAt: "desc" } }),
  ]);
  return (
    <div className="stack">
      <h1>{industry.name}</h1>
      <p>Status: {industry.status}</p>
      <IndustryForm industry={industry} solutions={solutions} media={media.map((item) => ({ id: item.id, name: item.originalName }))} />
      <form className="toolbar" action={changeIndustryStatus}>
        <CsrfField />
        <input type="hidden" name="id" value={industry.id} />
        <StatusOptions current={industry.status} user={user} publishPermission="industries.publish" />
        <button className="button" type="submit">Update status</button>
      </form>
    </div>
  );
}
