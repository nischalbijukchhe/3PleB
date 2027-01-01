import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { createSolutionCategory } from "@/app/admin/actions";

export default async function SolutionsAdmin() {
  await requirePermission("solutions.read");
  const [solutions, categories] = await Promise.all([
    prisma.solution.findMany({ include: { category: true }, orderBy: { updatedAt: "desc" } }),
    prisma.solutionCategory.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="stack">
      <div className="admin-top"><h1>Solutions</h1><a className="button" href="/admin/solutions/new">Add Solution</a></div>
      <table className="table">
        <thead><tr><th>Name</th><th>Category</th><th>Status</th></tr></thead>
        <tbody>
          {solutions.map((solution) => (
            <tr key={solution.id}>
              <td><a href={`/admin/solutions/${solution.id}`}>{solution.name}</a></td>
              <td>{solution.category?.name}</td>
              <td>{solution.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <form className="form card" action={createSolutionCategory}>
        <h2>Add category</h2>
        <CsrfField />
        <label>Category name<input name="name" required /></label>
        <button className="button secondary" type="submit">Save category</button>
        <p className="muted">{categories.map((category) => category.name).join(", ")}</p>
      </form>
    </div>
  );
}
