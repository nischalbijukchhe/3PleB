import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { saveUser } from "@/app/admin/actions";

export default async function UsersAdmin() {
  await requirePermission("users.manage");
  const users = await prisma.user.findMany({ include: { roles: { include: { role: true } } }, orderBy: { email: "asc" } });
  return (
    <div className="stack">
      <h1>Users</h1>
      {users.map((user) => (
        <form className="form card" action={saveUser} key={user.id}>
          <CsrfField />
          <input type="hidden" name="id" value={user.id} />
          <label>Name<input name="name" defaultValue={user.name} /></label>
          <label>Email<input name="email" type="email" defaultValue={user.email} /></label>
          <label>Role
            <select name="role" defaultValue={user.roles[0]?.role.key || "VIEWER"}>
              {["SUPER_ADMIN", "ADMINISTRATOR", "EDITOR", "AUTHOR", "VIEWER"].map((role) => <option key={role}>{role}</option>)}
            </select>
          </label>
          <label>New password<input name="password" type="password" /></label>
          <label style={{ gridTemplateColumns: "auto 1fr" }}><input type="checkbox" name="active" defaultChecked={user.active} /><span>Active</span></label>
          <button className="button secondary" type="submit">Save user</button>
        </form>
      ))}
      <form className="form card" action={saveUser}>
        <h2>Add user</h2>
        <CsrfField />
        <label>Name<input name="name" required /></label>
        <label>Email<input name="email" type="email" required /></label>
        <label>Password<input name="password" type="password" required minLength={12} /></label>
        <label>Role
          <select name="role" defaultValue="EDITOR">
            {["ADMINISTRATOR", "EDITOR", "AUTHOR", "VIEWER"].map((role) => <option key={role}>{role}</option>)}
          </select>
        </label>
        <button className="button" type="submit">Create user</button>
      </form>
    </div>
  );
}
