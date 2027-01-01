import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export default async function ProductsAdmin() {
  await requirePermission("solutions.read");
  const solutions = await prisma.solution.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="stack">
      <h1>Products</h1>
      <p>Product records are the published solution catalog and each solution’s dedicated domain. Administrators add products by creating solutions.</p>
      <table className="table">
        <thead><tr><th>Product</th><th>Domain</th><th>Status</th></tr></thead>
        <tbody>
          {solutions.map((solution) => (
            <tr key={solution.id}>
              <td><a href={`/admin/solutions/${solution.id}`}>{solution.name}</a></td>
              <td>{solution.externalDomain || "No external domain"}</td>
              <td>{solution.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
