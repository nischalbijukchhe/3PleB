import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { deleteNavigationItem, saveNavigationItem } from "@/app/admin/actions";

export default async function NavigationAdmin() {
  await requirePermission("dashboard.read");
  const menus = await prisma.navigationMenu.findMany({
    include: { items: { orderBy: { sortOrder: "asc" } } },
    orderBy: { name: "asc" },
  });
  return (
    <div className="stack">
      <h1>Navigation</h1>
      {menus.map((menu) => (
        <section className="card stack" key={menu.id}>
          <h2>{menu.name}</h2>
          {menu.items.map((item) => (
            <form className="form" action={saveNavigationItem} key={item.id}>
              <CsrfField />
              <input type="hidden" name="id" value={item.id} />
              <input type="hidden" name="menuId" value={menu.id} />
              <label>Label<input name="label" defaultValue={item.label} /></label>
              <label>Destination<input name="href" defaultValue={item.href} /></label>
              <label>Order<input name="sortOrder" type="number" defaultValue={item.sortOrder} /></label>
              <label>Parent
                <select name="parentId" defaultValue={item.parentId || ""}>
                  <option value="">Top level</option>
                  {menu.items.filter((candidate) => candidate.id !== item.id).map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>{candidate.label}</option>
                  ))}
                </select>
              </label>
              <label style={{ gridTemplateColumns: "auto 1fr" }}><input type="checkbox" name="visible" defaultChecked={item.visible} /><span>Visible</span></label>
              <label style={{ gridTemplateColumns: "auto 1fr" }}><input type="checkbox" name="external" defaultChecked={item.external} /><span>External link</span></label>
              <label style={{ gridTemplateColumns: "auto 1fr" }}><input type="checkbox" name="cta" defaultChecked={item.cta} /><span>CTA style</span></label>
              <button className="button secondary" type="submit">Save item</button>
              {item.systemKey ? <p className="muted">Essential route. It can be edited but not deleted.</p> : (
                <button className="button secondary" formAction={deleteNavigationItem} type="submit">Delete</button>
              )}
            </form>
          ))}
          <form className="form" action={saveNavigationItem}>
            <h3>Add item</h3>
            <CsrfField />
            <input type="hidden" name="menuId" value={menu.id} />
            <label>Label<input name="label" required /></label>
            <label>Destination<input name="href" required /></label>
            <label>Order<input name="sortOrder" type="number" defaultValue={menu.items.length} /></label>
            <label style={{ gridTemplateColumns: "auto 1fr" }}><input type="checkbox" name="visible" defaultChecked /><span>Visible</span></label>
            <button className="button" type="submit">Add item</button>
          </form>
        </section>
      ))}
    </div>
  );
}
