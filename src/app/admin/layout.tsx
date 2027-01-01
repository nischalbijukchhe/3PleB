import { getSessionUser } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) return <>{children}</>;
  return (
    <div className="admin-shell">
      <aside className="admin-nav">
        <div className="brand" style={{ color: "white", marginBottom: 8 }}>Purpleclone CMS</div>
        <p style={{ color: "#c9c6ea", marginTop: 0 }}>{user.name}</p>
        <AdminNav />
        <form action="/api/auth/logout" method="post" style={{ marginTop: 18 }}>
          <button className="button secondary" type="submit">Sign out</button>
        </form>
      </aside>
      <div className="admin-main">{children}</div>
    </div>
  );
}
