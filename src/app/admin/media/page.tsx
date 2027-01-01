import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { deleteMedia, updateMedia, uploadMedia } from "@/app/admin/actions";
import { mediaReferences } from "@/lib/media-usage";

export default async function MediaAdmin({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePermission("media.read");
  const { q } = await searchParams;
  const assets = await prisma.mediaAsset.findMany({
    where: q ? { OR: [{ originalName: { contains: q, mode: "insensitive" } }, { altText: { contains: q, mode: "insensitive" } }, { category: { contains: q, mode: "insensitive" } }] } : undefined,
    orderBy: { createdAt: "desc" },
  });
  const usage = await Promise.all(assets.map(async (asset) => ({ id: asset.id, refs: await mediaReferences(asset.id) })));
  return (
    <div className="stack">
      <h1>Media library</h1>
      <form className="toolbar" method="get">
        <input name="q" placeholder="Search media" defaultValue={q || ""} />
        <button className="button secondary" type="submit">Search</button>
      </form>
      <form className="form card" action={uploadMedia}>
        <CsrfField />
        <p>Upload a photograph or illustration. Images need to be at least 64 pixels on each side so the public site can show them clearly.</p>
        <label>File<input type="file" name="file" required accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain" /></label>
        <label>Alt text<input name="altText" /></label>
        <label>Category<input name="category" defaultValue="general" /></label>
        <button className="button" type="submit">Upload</button>
      </form>
      <div className="media-grid">
        {assets.map((asset) => {
          const refs = usage.find((row) => row.id === asset.id)?.refs;
          const count = (refs?.pages.length || 0) + (refs?.solutions.length || 0) + (refs?.industries.length || 0) + (refs?.articles.length || 0) + (refs?.reusable.length || 0);
          return (
            <article className="card" key={asset.id}>
              {asset.kind === "IMAGE" ? (
                <img className="media-thumb" src={`/media/${asset.id}?size=thumb&v=${asset.checksum}`} alt={asset.altText || asset.originalName} width={640} height={400} />
              ) : (
                <p className="media-thumb media-file">{asset.originalName}</p>
              )}
              <p>{asset.originalName}</p>
              <p className="muted">
                {asset.kind === "IMAGE" && asset.width && asset.height ? `${asset.width} × ${asset.height}` : asset.kind}
                {" · "}
                Used by {count} records
              </p>
              <form className="form" action={updateMedia}>
                <CsrfField />
                <input type="hidden" name="id" value={asset.id} />
                <label>Alt text<input name="altText" defaultValue={asset.altText} /></label>
                <label>Category<input name="category" defaultValue={asset.category} /></label>
                <label>Replace file<input type="file" name="file" /></label>
                <button className="button secondary" type="submit">Save</button>
              </form>
              <form action={deleteMedia}>
                <CsrfField />
                <input type="hidden" name="id" value={asset.id} />
                <button className="button secondary" type="submit">Delete</button>
              </form>
            </article>
          );
        })}
      </div>
    </div>
  );
}
