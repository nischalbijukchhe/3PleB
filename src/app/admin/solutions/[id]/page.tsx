import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { SolutionForm } from "@/components/admin/SolutionForm";
import { changeSolutionStatus } from "@/app/admin/actions";
import { StatusOptions } from "@/components/admin/StatusOptions";

export default async function EditSolutionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("solutions.read");
  const { id } = await params;
  const solution = await prisma.solution.findUnique({ where: { id }, include: { industries: true } });
  if (!solution) notFound();
  const [categories, industries, media] = await Promise.all([
    prisma.solutionCategory.findMany(),
    prisma.industry.findMany({ orderBy: { name: "asc" } }),
    prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return (
    <div className="stack">
      <div className="admin-top">
        <h1>{solution.name}</h1>
        <a className="button secondary" href={`/solutions/${solution.slug}`}>View public page</a>
      </div>
      <p>Status: {solution.status}. Every solution remains associated with SajiloFlow.</p>
      <SolutionForm solution={solution} categories={categories} industries={industries} media={media.map((item) => ({ id: item.id, name: item.originalName }))} />
      <form className="toolbar" action={changeSolutionStatus}>
        <CsrfField />
        <input type="hidden" name="id" value={solution.id} />
        <StatusOptions current={solution.status} user={user} publishPermission="solutions.publish" />
        <button className="button" type="submit">Update status</button>
      </form>
    </div>
  );
}
