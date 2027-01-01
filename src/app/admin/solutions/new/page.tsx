import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { SolutionForm } from "@/components/admin/SolutionForm";

export default async function NewSolutionPage() {
  await requirePermission("solutions.write");
  const [categories, industries, media] = await Promise.all([
    prisma.solutionCategory.findMany(),
    prisma.industry.findMany({ orderBy: { name: "asc" } }),
    prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return (
    <div className="stack">
      <h1>Add solution</h1>
      <p>New solutions are associated with SajiloFlow when published.</p>
      <SolutionForm categories={categories} industries={industries} media={media.map((item) => ({ id: item.id, name: item.originalName }))} />
    </div>
  );
}
