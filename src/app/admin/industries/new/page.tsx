import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { IndustryForm } from "@/components/admin/IndustryForm";

export default async function NewIndustryPage() {
  await requirePermission("industries.write");
  const [solutions, media] = await Promise.all([
    prisma.solution.findMany({ orderBy: { name: "asc" } }),
    prisma.mediaAsset.findMany({ take: 100, orderBy: { createdAt: "desc" } }),
  ]);
  return (
    <div className="stack">
      <h1>Add industry</h1>
      <IndustryForm solutions={solutions} media={media.map((item) => ({ id: item.id, name: item.originalName }))} />
    </div>
  );
}
