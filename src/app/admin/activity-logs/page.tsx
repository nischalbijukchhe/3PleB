import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export default async function ActivityLogsPage() {
  await requirePermission("audit.read");
  const logs = await prisma.auditLog.findMany({ include: { actor: true }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="stack">
      <h1>Activity logs</h1>
      <table className="table">
        <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Summary</th></tr></thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id}>
              <td>{log.createdAt.toISOString()}</td>
              <td>{log.actor?.email || "system"}</td>
              <td>{log.action}</td>
              <td>{log.summary}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
