import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { formatAdminTime } from "@/lib/format";

export default async function DashboardPage() {
  await requirePermission("dashboard.read");
  const [
    publishedPages,
    draftPages,
    publishedSolutions,
    activeIndustries,
    publishedArticles,
    pendingEnquiries,
    recentPages,
    recentLogs,
  ] = await Promise.all([
    prisma.page.count({ where: { status: "PUBLISHED" } }),
    prisma.page.count({ where: { status: "DRAFT" } }),
    prisma.solution.count({ where: { status: "PUBLISHED" } }),
    prisma.industry.count({ where: { status: "PUBLISHED" } }),
    prisma.article.count({ where: { status: "PUBLISHED" } }),
    prisma.enquiry.count({ where: { status: { in: ["NEW", "ASSIGNED", "IN_PROGRESS"] } } }),
    prisma.page.findMany({ orderBy: { updatedAt: "desc" }, take: 6 }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { actor: true } }),
  ]);

  return (
    <div className="stack">
      <div className="admin-top">
        <div>
          <div className="eyebrow">Overview</div>
          <h1>Dashboard</h1>
        </div>
      </div>
      <div className="stats">
        <div className="stat"><span>Published pages</span><strong>{publishedPages}</strong></div>
        <div className="stat"><span>Draft pages</span><strong>{draftPages}</strong></div>
        <div className="stat"><span>Published solutions</span><strong>{publishedSolutions}</strong></div>
        <div className="stat"><span>Active industries</span><strong>{activeIndustries}</strong></div>
        <div className="stat"><span>Published articles</span><strong>{publishedArticles}</strong></div>
        <div className="stat"><span>Pending enquiries</span><strong>{pendingEnquiries}</strong></div>
      </div>
      <div className="toolbar">
        <a className="button" href="/admin/pages/new">Create Page</a>
        <a className="button" href="/admin/solutions/new">Add Solution</a>
        <a className="button" href="/admin/industries/new">Add Industry</a>
        <a className="button" href="/admin/insights/new">Publish Article</a>
        <a className="button secondary" href="/admin/media">Upload Media</a>
        <a className="button secondary" href="/admin/enquiries">View Enquiries</a>
      </div>
      <div className="two-col">
        <section className="card">
          <h2>Recent content modifications</h2>
          <ul>
            {recentPages.map((page) => (
              <li key={page.id}><a href={`/admin/pages/${page.id}`}>{page.title}</a> · {page.status} · {formatAdminTime(page.updatedAt)}</li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h2>Recent administrative activities</h2>
          <ul>
            {recentLogs.map((log) => (
              <li key={log.id}>{log.summary} · {log.actor?.email || "system"}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
