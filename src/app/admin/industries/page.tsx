import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export default async function IndustriesAdmin() {
  await requirePermission("industries.read");
  const industries = await prisma.industry.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="stack">
      <div className="admin-top"><h1>Industries</h1><a className="button" href="/admin/industries/new">Add Industry</a></div>
      <table className="table">
        <thead><tr><th>Name</th><th>Status</th></tr></thead>
        <tbody>
          {industries.map((industry) => (
            <tr key={industry.id}><td><a href={`/admin/industries/${industry.id}`}>{industry.name}</a></td><td>{industry.status}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
