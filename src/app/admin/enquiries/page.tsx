import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export default async function EnquiriesAdmin({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const user = await requirePermission("enquiries.read");
  const params = await searchParams;
  const enquiries = await prisma.enquiry.findMany({
    where: {
      ...(params.status ? { status: params.status as "NEW" } : {}),
      ...(params.q
        ? { OR: [{ name: { contains: params.q, mode: "insensitive" } }, { email: { contains: params.q, mode: "insensitive" } }, { organization: { contains: params.q, mode: "insensitive" } }] }
        : {}),
    },
    orderBy: { createdAt: "desc" },
  });
  return (
    <div className="stack">
      <div className="admin-top">
        <h1>Enquiries</h1>
        {user.permissions.includes("enquiries.export") ? <a className="button secondary" href="/api/admin/enquiries/export">Export</a> : null}
      </div>
      <form className="toolbar" method="get">
        <input name="q" placeholder="Search" defaultValue={params.q || ""} />
        <select name="status" defaultValue={params.status || ""}>
          <option value="">All statuses</option>
          {["NEW", "ASSIGNED", "IN_PROGRESS", "RESPONDED", "CLOSED"].map((status) => <option key={status}>{status}</option>)}
        </select>
        <button className="button secondary" type="submit">Filter</button>
      </form>
      <table className="table">
        <thead><tr><th>Name</th><th>Organization</th><th>Status</th><th>Received</th></tr></thead>
        <tbody>
          {enquiries.map((enquiry) => (
            <tr key={enquiry.id}>
              <td><a href={`/admin/enquiries/${enquiry.id}`}>{enquiry.name}</a></td>
              <td>{enquiry.organization}</td>
              <td>{enquiry.status}</td>
              <td>{enquiry.createdAt.toISOString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
