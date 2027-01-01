import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { CsrfField } from "@/components/admin/CsrfField";
import { updateEnquiry } from "@/app/admin/actions";

export default async function EnquiryDetail({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("enquiries.read");
  const { id } = await params;
  const enquiry = await prisma.enquiry.findUnique({
    where: { id },
    include: { notes: { include: { author: true }, orderBy: { createdAt: "desc" } }, assignments: { include: { assignee: true }, orderBy: { createdAt: "desc" } } },
  });
  if (!enquiry) notFound();
  const users = await prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  return (
    <div className="stack">
      <h1>{enquiry.name}</h1>
      <article className="card">
        <p>{[enquiry.organization, enquiry.email, enquiry.phone, enquiry.country].filter(Boolean).join(" · ")}</p>
        <p>{enquiry.enquiryType}</p>
        <p>{enquiry.message}</p>
        <p>Consent: {enquiry.consent ? "Yes" : "No"}</p>
        <p>Status: {enquiry.status}</p>
      </article>
      <form className="form card" action={updateEnquiry}>
        <CsrfField />
        <input type="hidden" name="id" value={enquiry.id} />
        <label>Status
          <select name="status" defaultValue={enquiry.status}>
            {["NEW", "ASSIGNED", "IN_PROGRESS", "RESPONDED", "CLOSED"].map((status) => <option key={status}>{status}</option>)}
          </select>
        </label>
        <label>Assign to
          <select name="assigneeId" defaultValue="">
            <option value="">No change</option>
            {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
          </select>
        </label>
        <label>Internal note<textarea name="note" /></label>
        <button className="button" type="submit">Update enquiry</button>
      </form>
      <section className="card">
        <h2>Internal notes</h2>
        <ul>{enquiry.notes.map((note) => <li key={note.id}>{note.author.name}: {note.body}</li>)}</ul>
      </section>
    </div>
  );
}
