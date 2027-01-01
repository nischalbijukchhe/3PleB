import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function VisitorPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (!hasPermission(user.permissions, "pages.read")) redirect("/admin");
  const { id } = await params;
  const { view } = await searchParams;
  const page = await prisma.page.findUnique({ where: { id } });
  if (!page) notFound();
  const mobile = view === "mobile";
  return (
    <div className="visitor-preview">
      <div className="admin-top">
        <div>
          <h1>{mobile ? "Mobile preview" : "Desktop preview"}</h1>
          <p>{page.title} · {page.status}. This is the page as visitors see it.</p>
        </div>
        <div className="toolbar">
          <a className={`button ${mobile ? "secondary" : ""}`} href={`/preview/view/${page.id}?view=desktop`}>Desktop preview</a>
          <a className={`button ${mobile ? "" : "secondary"}`} href={`/preview/view/${page.id}?view=mobile`}>Mobile preview</a>
          <a className="button secondary" href={`/admin/pages/${page.id}`}>Back to editor</a>
        </div>
      </div>
      <div className={`preview-stage ${mobile ? "mobile" : "desktop"}`}>
        <iframe title={`${mobile ? "Mobile" : "Desktop"} preview of ${page.title}`} src={`/preview/pages/${page.id}`} />
      </div>
    </div>
  );
}
